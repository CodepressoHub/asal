<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\Organisation;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TenancyTest extends TestCase
{
    use RefreshDatabase;

    /** Authenticate as this user. Guards are reset so a test can switch users between requests. */
    private function as(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('test')->plainTextToken);
    }

    public function test_signup_creates_an_organisation_with_the_signer_as_admin(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Aisyah',
            'email' => 'aisyah@example.test',
            'password' => 'password123',
            'organisation' => 'Jabatan Contoh',
        ])->assertCreated();

        $response->assertJsonPath('user.role', 'admin')->assertJsonPath('user.organisation.name', 'Jabatan Contoh');
        $this->assertSame('free', Organisation::first()->plan);
    }

    public function test_organisations_cannot_see_or_touch_each_others_documents(): void
    {
        Storage::fake('local');
        $a = User::factory()->create(['role' => 'admin']);
        $b = User::factory()->create(['role' => 'admin']);

        $upload = $this->as($a)->postJson('/api/documents', [
            'document' => UploadedFile::fake()->createWithContent('a.txt', 'Secret circular of organisation A.'),
        ])->assertCreated();
        $id = $upload->json('document.id');

        $tb = $b;
        $this->as($tb)->getJson('/api/documents')->assertOk()->assertJsonCount(0, 'documents');
        $this->as($tb)->getJson("/api/documents/$id")->assertNotFound();
        $this->as($tb)->getJson("/api/documents/$id/file")->assertNotFound();
        $this->as($tb)->patchJson("/api/documents/$id/approval", ['is_approved' => false])->assertNotFound();
        $this->as($tb)->deleteJson("/api/documents/$id")->assertNotFound();

        // Asking about its id is rejected like any unknown id, so nothing can be cited or probed.
        $this->as($tb)->postJson('/api/questions', ['question' => 'secret circular', 'document_ids' => [$id]])
            ->assertUnprocessable()->assertJsonValidationErrors('document_ids.0');

        // And an unrestricted question never reaches it either.
        $this->as($tb)->postJson('/api/questions', ['question' => 'secret circular'])
            ->assertCreated()->assertJsonPath('chat.citations', []);
    }

    public function test_plan_document_limit_is_enforced(): void
    {
        Storage::fake('local');
        $user = User::factory()->create(['role' => 'admin']);
        $user->organisation->update(['plan' => 'free']);
        config(['plans.plans.free.documents' => 1]);
        $token = $user;

        $file = fn () => UploadedFile::fake()->createWithContent('x.txt', 'Some circular text.');
        $this->as($token)->postJson('/api/documents', ['document' => $file()])->assertCreated();
        $this->as($token)->postJson('/api/documents', ['document' => $file()])
            ->assertUnprocessable()->assertJsonValidationErrors('document');
    }

    public function test_admin_can_add_members_within_plan_limit_and_users_cannot(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $admin->organisation->update(['plan' => 'free']);
        config(['plans.plans.free.members' => 2]);
        $token = $admin;
        $member = ['name' => 'M', 'email' => 'm@example.test', 'password' => 'password123'];

        $this->as($token)->postJson('/api/members', $member)->assertCreated()->assertJsonPath('member.role', 'user');
        $this->as($token)->postJson('/api/members', ['email' => 'n@example.test'] + $member)
            ->assertUnprocessable();

        $plain = User::where('email', 'm@example.test')->first();
        $this->as($plain)->postJson('/api/members', ['email' => 'z@example.test'] + $member)->assertForbidden();
    }

    public function test_monthly_question_limit_is_enforced(): void
    {
        $user = User::factory()->create(['role' => 'admin']);
        $user->organisation->update(['plan' => 'free']);
        config(['plans.plans.free.questions_per_month' => 1]);
        $token = $user;

        $this->as($token)->postJson('/api/questions', ['question' => 'first question here'])->assertCreated();
        $this->as($token)->postJson('/api/questions', ['question' => 'second question here'])
            ->assertUnprocessable()->assertJsonValidationErrors('question');
    }

    public function test_plain_users_cannot_approve_or_revoke_but_can_request_approval(): void
    {
        Storage::fake('local');
        $admin = User::factory()->create(['role' => 'admin']);
        $member = User::factory()->create(['role' => 'user', 'organisation_id' => $admin->organisation_id]);

        $id = $this->as($member)->postJson('/api/documents', [
            'document' => UploadedFile::fake()->createWithContent('m.txt', 'A member circular about leave.'),
        ])->assertCreated()->assertJsonPath('document.is_approved', false)->json('document.id');

        // A plain user can never approve or revoke...
        $this->as($member)->patchJson("/api/documents/$id/approval", ['is_approved' => true])->assertForbidden();

        // ...but can ask. Asking twice is harmless.
        $this->as($member)->postJson("/api/documents/$id/request-approval")->assertOk()
            ->assertJsonPath('document.is_approved', false);
        $this->as($member)->postJson("/api/documents/$id/request-approval")->assertOk();
        $this->assertNotNull(Document::find($id)->approval_requested_at);

        // Someone else's document cannot be requested, and other organisations cannot see it.
        $other = User::factory()->create(['role' => 'user', 'organisation_id' => $admin->organisation_id]);
        $this->as($other)->postJson("/api/documents/$id/request-approval")->assertForbidden();
        $outsider = User::factory()->create(['role' => 'admin']);
        $this->as($outsider)->postJson("/api/documents/$id/request-approval")->assertNotFound();

        // The admin answers it; the request is cleared and a user cannot revoke afterwards.
        $this->as($admin)->patchJson("/api/documents/$id/approval", ['is_approved' => true])->assertOk()
            ->assertJsonPath('document.approval_requested_at', null)->assertJsonPath('document.is_approved', true);
        $this->as($member)->patchJson("/api/documents/$id/approval", ['is_approved' => false])->assertForbidden();
        $this->as($member)->postJson("/api/documents/$id/request-approval")->assertUnprocessable();
    }

    public function test_production_seeds_no_demo_accounts_or_documents(): void
    {
        Storage::fake('local');
        $this->app['env'] = 'production';

        (new DatabaseSeeder)->run(); // not $this->seed(): the db:seed command prompts for confirmation in production

        $this->assertSame(0, User::count());
        $this->assertSame(0, Document::count());
        $this->assertSame(0, Organisation::count());
    }

    public function test_admin_can_add_sample_data_once_and_users_cannot(): void
    {
        Storage::fake('local');
        $admin = User::factory()->create(['role' => 'admin']);

        $this->as($admin)->postJson('/api/sample-data')->assertOk()->assertJsonPath('added', 5);
        $this->assertSame(5, Document::where('organisation_id', $admin->organisation_id)->where('is_approved', true)->count());

        $this->as($admin)->postJson('/api/sample-data')->assertOk()->assertJsonPath('added', 0); // idempotent
        $this->assertSame(5, Document::count());

        $plain = User::factory()->create(['role' => 'user']);
        $this->as($plain)->postJson('/api/sample-data')->assertForbidden();
    }

    public function test_sample_data_respects_the_plan_document_limit(): void
    {
        Storage::fake('local');
        $admin = User::factory()->create(['role' => 'admin']);
        $admin->organisation->update(['plan' => 'free']);
        config(['plans.plans.free.documents' => 3]);

        $this->as($admin)->postJson('/api/sample-data')->assertUnprocessable()->assertJsonValidationErrors('documents');
        $this->assertSame(0, Document::count());
    }

    public function test_seeder_adds_five_approved_starter_documents_once(): void
    {
        Storage::fake('local');
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(5, Document::count());
        $this->assertSame(5, Document::where('status', 'ready')->where('is_approved', true)->count());

        $user = User::where('email', 'user@asal.test')->first();
        $this->as($user)->postJson('/api/questions', ['question' => 'bila Dasar Psikologi Agensi berkuat kuasa'])
            ->assertCreated()
            ->assertJsonPath('chat.citations.0.document_title', 'Pekeliling Contoh Bil. 3: Dasar Psikologi Agensi (3 Nov 2026)');
    }
}
