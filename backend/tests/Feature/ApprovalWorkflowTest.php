<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/*
  A member's upload is held until an admin approves it:
  queued for the admin, visible to its owner as pending, and never used in answers.
*/
class ApprovalWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $member;

    private User $colleague;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        config(['services.openai.key' => null]);

        $this->admin = User::factory()->create(['role' => 'admin']);
        $this->member = User::factory()->create(['role' => 'user', 'organisation_id' => $this->admin->organisation_id]);
        $this->colleague = User::factory()->create(['role' => 'user', 'organisation_id' => $this->admin->organisation_id]);
    }

    private function as(User $user): static
    {
        Sanctum::actingAs($user);

        return $this;
    }

    private function uploadAsMember(): int
    {
        return $this->as($this->member)->postJson('/api/documents', [
            'title' => '[TEST] Mesyuarat Lahitan Agenda AI',
            'document' => UploadedFile::fake()->createWithContent(
                'mesyuarat.txt',
                'Minit mesyuarat Lahitan. Agenda utama ialah zorbagenda kecerdasan buatan untuk agensi.',
            ),
        ])->assertCreated()->json('document.id');
    }

    private function citedIds(User $user, string $question): array
    {
        return collect($this->as($user)->postJson('/api/questions', ['question' => $question])->assertCreated()->json('chat.citations'))
            ->pluck('document_id')->unique()->values()->all();
    }

    public function test_a_member_upload_is_held_and_queued_for_the_admin(): void
    {
        $id = $this->uploadAsMember();

        $document = Document::find($id);
        $this->assertFalse($document->is_approved);
        $this->assertSame('ready', $document->status);
        $this->assertNotNull($document->approval_requested_at, 'uploads go to the admin queue without a manual request');

        // The admin sees it waiting, the owner sees it as pending, a colleague does not see it at all.
        $this->as($this->admin)->getJson('/api/documents')->assertOk()
            ->assertJsonFragment(['id' => $id, 'is_approved' => false]);
        $this->as($this->member)->getJson('/api/documents')->assertOk()
            ->assertJsonFragment(['id' => $id, 'is_approved' => false]);
        $this->assertNotContains($id, collect($this->as($this->colleague)->getJson('/api/documents')->json('documents'))->pluck('id'));
    }

    public function test_a_held_document_is_never_used_in_answers(): void
    {
        $id = $this->uploadAsMember();

        $this->assertNotContains($id, $this->citedIds($this->member, 'zorbagenda'), 'the owner cannot ask against a held document');
        $this->assertNotContains($id, $this->citedIds($this->admin, 'zorbagenda'), 'admins only get answers from approved documents too');

        // Picking it as a source explicitly does not get round the hold either.
        $chat = $this->as($this->member)->postJson('/api/questions', ['question' => 'zorbagenda', 'document_ids' => [$id]])
            ->assertCreated()->json('chat');
        $this->assertNotContains($id, collect($chat['citations'])->pluck('document_id'));
    }

    public function test_once_approved_everyone_in_the_organisation_can_use_it(): void
    {
        $id = $this->uploadAsMember();

        $this->as($this->admin)->patchJson("/api/documents/$id/approval", ['is_approved' => true])->assertOk()
            ->assertJsonPath('document.is_approved', true)
            ->assertJsonPath('document.approval_requested_at', null);

        $this->assertContains($id, $this->citedIds($this->member, 'zorbagenda'));
        $this->assertContains($id, $this->citedIds($this->colleague, 'zorbagenda'));
        $this->assertContains($id, collect($this->as($this->colleague)->getJson('/api/documents')->json('documents'))->pluck('id'));
    }

    public function test_revoking_holds_it_again(): void
    {
        $id = $this->uploadAsMember();
        $this->as($this->admin)->patchJson("/api/documents/$id/approval", ['is_approved' => true])->assertOk();
        $this->as($this->admin)->patchJson("/api/documents/$id/approval", ['is_approved' => false])->assertOk();

        $this->assertNotContains($id, $this->citedIds($this->member, 'zorbagenda'));
        $this->assertNotContains($id, collect($this->as($this->colleague)->getJson('/api/documents')->json('documents'))->pluck('id'));
    }

    public function test_admin_uploads_are_approved_straight_away(): void
    {
        $id = $this->as($this->admin)->postJson('/api/documents', [
            'document' => UploadedFile::fake()->createWithContent('admin.txt', 'Pekeliling zorbagenda daripada pentadbir.'),
        ])->assertCreated()->assertJsonPath('document.is_approved', true)->json('document.id');

        $this->assertNull(Document::find($id)->approval_requested_at);
        $this->assertContains($id, $this->citedIds($this->member, 'zorbagenda'));
    }
}
