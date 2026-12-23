<?php

namespace Tests\Feature;

use App\Models\ChatMessage;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DemoModeTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_login_is_404_when_demo_is_off(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->postJson('/api/auth/demo')->assertNotFound();
        $this->getJson('/api/config')->assertOk()->assertJson(['demo' => false]);
    }

    public function test_guest_login_works_in_demo_mode(): void
    {
        config(['demo.enabled' => true]);
        Storage::fake('local');
        $this->seed(DatabaseSeeder::class);

        $this->getJson('/api/config')->assertJson(['demo' => true]);
        $this->postJson('/api/auth/demo')
            ->assertOk()
            ->assertJsonPath('user.email', 'user@asal.test')
            ->assertJsonStructure(['token']);
    }

    public function test_signup_and_uploads_are_blocked_in_demo_mode(): void
    {
        config(['demo.enabled' => true]);
        Storage::fake('local');
        $this->seed(DatabaseSeeder::class);

        $this->postJson('/api/register', [
            'name' => 'X', 'email' => 'x@example.com', 'password' => 'password123', 'organisation' => 'X Co',
        ])->assertForbidden()->assertJsonPath('code', 'demo_read_only');

        Sanctum::actingAs(User::where('email', 'admin@asal.test')->first());

        $this->postJson('/api/documents', ['file' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf')])
            ->assertForbidden()->assertJsonPath('code', 'demo_read_only');
        $this->postJson('/api/members', ['name' => 'N', 'email' => 'n@example.com', 'password' => 'password123'])
            ->assertForbidden()->assertJsonPath('code', 'demo_read_only');
        $this->deleteJson('/api/chats')->assertForbidden();
        $this->getJson('/api/documents')->assertOk();
    }

    public function test_normal_behaviour_unchanged_when_demo_is_off(): void
    {
        $this->postJson('/api/register', [
            'name' => 'X', 'email' => 'x@example.com', 'password' => 'password123', 'organisation' => 'X Co',
        ])->assertCreated();
    }

    public function test_demo_reset_reseeds_and_clears_chats(): void
    {
        config(['demo.enabled' => true]);
        Storage::fake('local');
        $this->seed(DatabaseSeeder::class);
        $user = User::where('email', 'user@asal.test')->first();
        ChatMessage::create(['user_id' => $user->id, 'question' => 'q', 'answer' => 'a', 'citations' => [], 'document_ids' => [], 'provider' => 'extractive']);

        $this->artisan('asal:demo-reset')->assertSuccessful();

        $this->assertSame(0, ChatMessage::withTrashed()->count());
    }
}
