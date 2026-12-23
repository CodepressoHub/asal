<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DocumentAssistantTest extends TestCase
{
    use RefreshDatabase;

    public function test_file_overview_question_uses_document_content_without_keyword_overlap(): void
    {
        Storage::fake('local');
        config(['services.openai.key' => null]);

        $user = User::factory()->create(['role' => 'admin']);
        $token = $user->createToken('test')->plainTextToken;
        $upload = $this->withToken($token)
            ->postJson('/api/documents', [
                'title' => 'Workshop memo',
                'document' => UploadedFile::fake()->createWithContent(
                    'workshop.txt',
                    'The memo directs staff to attend a two-day workshop in Melaka. '
                    .'The workshop covers agency onboarding and requires travel claims through HRMIS.'
                ),
            ])
            ->assertCreated();

        foreach (["What's this file all about?", 'what is this file', 'what is this **file**', 'whats this file', '**whats** this **file**', 'what’s this file'] as $question) {
            $this->withToken($token)
                ->postJson('/api/questions', [
                    'question' => $question,
                    'document_ids' => [$upload->json('document.id')],
                ])
                ->assertCreated()
                ->assertJsonPath('chat.provider', 'local')
                ->assertJsonPath('chat.answer', fn (string $answer) => str_contains($answer, 'Summary: The memo directs staff to attend a two-day workshop in Melaka.') && str_contains($answer, 'travel claims through HRMIS.') && str_contains($answer, '[1]'))
                ->assertJsonPath('chat.citations.0.document_id', $upload->json('document.id'));
        }
    }

    public function test_local_overview_extracts_subject_date_and_venue_from_a_memo(): void
    {
        Storage::fake('local');
        config(['services.openai.key' => null]);

        $user = User::factory()->create(['role' => 'admin']);
        $token = $user->createToken('test')->plainTextToken;
        $upload = $this->withToken($token)
            ->postJson('/api/documents', [
                'title' => 'Memo',
                'document' => UploadedFile::fake()->createWithContent(
                    'memo.txt',
                    'Reference 123 MEMO SUBJECT: Staff duties for the pilot workshop. '
                    .'Staff are directed to prepare the event. Date: 30 October 2026 to 31 October 2026 '
                    .'Venue: Noble Resort Hotel, Melaka. Travel claims must use HRMIS.'
                ),
            ])
            ->assertCreated();

        $this->withToken($token)
            ->postJson('/api/questions', [
                'question' => 'Summarize this document',
                'document_ids' => [$upload->json('document.id')],
            ])
            ->assertCreated()
            ->assertJsonPath('chat.answer', fn (string $answer) => str_contains($answer, 'Staff duties for the pilot workshop.')
                && str_contains($answer, '30 October 2026 to 31 October 2026')
                && str_contains($answer, 'Noble Resort Hotel, Melaka.')
                && str_contains($answer, '[1]')
                && ! str_contains($answer, '[2]')
                && ! str_contains($answer, 'Reference 123'));
    }

    public function test_file_overview_requires_one_document_when_several_are_visible(): void
    {
        Storage::fake('local');

        $user = User::factory()->create(['role' => 'admin']);
        $token = $user->createToken('test')->plainTextToken;
        foreach (['one.txt', 'two.txt'] as $name) {
            $this->withToken($token)
                ->postJson('/api/documents', [
                    'document' => UploadedFile::fake()->createWithContent($name, 'Workshop instructions.'),
                ])
                ->assertCreated();
        }

        $this->withToken($token)
            ->postJson('/api/questions', ['question' => "What's this file all about?"])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('document_ids');
    }

    public function test_user_can_upload_document_and_ask_question(): void
    {
        Storage::fake('local');

        $user = User::factory()->create([
            'role' => 'admin',
            'password' => 'password',
        ]);

        $token = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');

        $this->withToken($token)
            ->postJson('/api/documents', [
                'title' => 'Employee Handbook',
                'document' => UploadedFile::fake()->createWithContent(
                    'handbook.txt',
                    'Annual leave entitlement is 18 days per calendar year. Claims above RM500 need director approval.'
                ),
            ])
            ->assertCreated()
            ->assertJsonPath('document.status', 'ready')
            ->assertJsonPath('document.is_approved', true);

        $this->withToken($token)
            ->postJson('/api/questions', [
                'question' => 'How many days annual leave are staff entitled to?',
            ])
            ->assertCreated()
            ->assertJsonPath('chat.provider', 'local')
            ->assertJsonFragment(['document_title' => 'Employee Handbook'])
            ->assertJsonFragment(['question' => 'How many days annual leave are staff entitled to?']);

        $this->withToken($token)
            ->getJson('/api/chats')
            ->assertOk()
            ->assertJsonCount(1, 'chats');
    }

    public function test_short_indonesian_terms_find_a_matching_document_window(): void
    {
        Storage::fake('local');

        $user = User::factory()->create([
            'role' => 'admin',
            'password' => 'password',
        ]);

        $token = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');

        $upload = $this->withToken($token)
            ->postJson('/api/documents', [
                'title' => 'Panduan Dokumen',
                'document' => UploadedFile::fake()->createWithContent(
                    'panduan.txt',
                    str_repeat('Maklumat umum organisasi dan pentadbiran. ', 130)
                    .'Pengaturan dokumen rasmi hendaklah mengikut nombor rujukan dan tarikh kelulusan.'
                ),
            ])
            ->assertCreated()
            ->assertJsonPath('document.status', 'ready');

        $this->withToken($token)
            ->postJson('/api/questions', [
                'question' => 'atur dokumen',
                'document_ids' => [$upload->json('document.id')],
            ])
            ->assertCreated()
            ->assertJsonFragment(['document_title' => 'Panduan Dokumen'])
            ->assertJsonPath('chat.citations.0.chunk', fn (string $chunk) => str_contains($chunk, 'Pengaturan dokumen'));
    }

    public function test_partial_generic_match_does_not_return_an_unrelated_answer(): void
    {
        Storage::fake('local');

        $user = User::factory()->create([
            'role' => 'admin',
            'password' => 'password',
        ]);

        $token = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');

        $upload = $this->withToken($token)
            ->postJson('/api/documents', [
                'title' => 'AWS Exam Guide',
                'document' => UploadedFile::fake()->createWithContent(
                    'aws.txt',
                    'This AWS exam guide lists services such as GuardDuty, Security Hub, AWS WAF, and AWS Backup.'
                ),
            ])
            ->assertCreated();

        $this->withToken($token)
            ->postJson('/api/questions', [
                'question' => 'how long exam duration aws',
                'document_ids' => [$upload->json('document.id')],
            ])
            ->assertCreated()
            ->assertJsonCount(0, 'chat.citations')
            ->assertJsonPath('chat.answer', fn (string $answer) => str_contains($answer, 'could not find'));
    }

    public function test_document_owner_can_remove_an_uploaded_document(): void
    {
        Storage::fake('local');

        $user = User::factory()->create(['password' => 'password']);
        $token = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');

        $documentId = $this->withToken($token)
            ->postJson('/api/documents', [
                'document' => UploadedFile::fake()->createWithContent('notes.txt', 'Temporary notes'),
            ])
            ->assertCreated()
            ->json('document.id');

        $this->withToken($token)
            ->deleteJson("/api/documents/{$documentId}")
            ->assertNoContent();

        $this->assertDatabaseMissing('documents', ['id' => $documentId]);
    }

    public function test_upload_normalizes_malformed_utf8_text(): void
    {
        Storage::fake('local');

        $user = User::factory()->create([
            'role' => 'admin',
            'password' => 'password',
        ]);

        $token = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');

        $this->withToken($token)
            ->postJson('/api/documents', [
                'document' => UploadedFile::fake()->createWithContent(
                    'legacy.txt',
                    "Readable text \xC3\x28 with invalid bytes."
                ),
            ])
            ->assertCreated()
            ->assertJsonPath('document.status', 'ready')
            ->assertJsonPath('document.summary', fn (string $summary) => mb_check_encoding($summary, 'UTF-8'));
    }
}
