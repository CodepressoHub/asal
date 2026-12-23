<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\User;
use App\Services\DocumentSearchService;
use App\Services\EmbeddingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SemanticSearchTest extends TestCase
{
    use RefreshDatabase;

    private function document(string $text): Document
    {
        $owner = User::factory()->create(['role' => 'admin']);

        return Document::create([
            'organisation_id' => $owner->organisation_id,
            'user_id' => $owner->id,
            'title' => 'Circular',
            'original_name' => 'c.txt',
            'mime_type' => 'text/plain',
            'path' => 'documents/c.txt',
            'size' => 1,
            'status' => 'ready',
            'is_approved' => true,
            'extracted_text' => $text,
        ]);
    }

    public function test_keyword_search_misses_a_synonym_question(): void
    {
        config(['services.embeddings.enabled' => false]);
        $document = $this->document('Officers receive fourteen days of annual leave every year.');

        $results = app(DocumentSearchService::class)->search('how much time off do staff get', collect([$document]));

        $this->assertSame([], $results);
    }

    public function test_semantic_search_finds_it_with_no_shared_keywords(): void
    {
        config(['services.embeddings.enabled' => true, 'services.embeddings.min_similarity' => 0.55]);

        // Fake embedder: "leave" and "time off" map to the same direction, everything else is orthogonal.
        Http::fake(function ($request) {
            $data = collect($request['input'])->map(function (string $text) {
                $vector = preg_match('/leave|time off/i', $text) ? [1.0, 0.0] : [0.0, 1.0];

                return ['embedding' => $vector];
            });

            return Http::response(['data' => $data->all()]);
        });

        $document = $this->document('Officers receive fourteen days of annual leave every year.');
        $this->assertTrue(app(EmbeddingService::class)->index($document));

        $results = app(DocumentSearchService::class)->search('how much time off do staff get', collect([$document->fresh()]));

        $this->assertCount(1, $results);
        $this->assertStringContainsString('annual leave', $results[0]['chunk']);
    }

    public function test_did_you_mean_suggests_real_words_from_the_documents(): void
    {
        config(['services.embeddings.enabled' => false]);
        $document = $this->document('Dasar Psikologi Sektor Awam. Panduan pembangunan kompetensi dan kesejahteraan psikologi.');
        $docs = collect([$document]);
        $search = app(DocumentSearchService::class);

        $this->assertSame([], $search->search('pisko', $docs));
        $this->assertSame('psikologi', $search->suggest('pisko', $docs)[0]['suggestions'][0]); // swapped letters + cut off
        $this->assertSame('kompetensi', $search->suggest('kompetnsi', $docs)[0]['suggestions'][0]); // missing letter
        $this->assertSame([], $search->suggest('psikologi', $docs)); // already a real word
        $this->assertSame([], $search->suggest('cafeteria', $docs)); // nothing close
    }

    public function test_questions_with_no_result_return_suggestions(): void
    {
        config(['services.embeddings.enabled' => false]);
        $document = $this->document('Dasar Psikologi Sektor Awam berkuat kuasa 1 Januari 2027.');
        $user = $document->owner;
        $token = $user->createToken('t')->plainTextToken;

        $this->withToken($token)->postJson('/api/questions', ['question' => 'pisko'])
            ->assertCreated()
            ->assertJsonPath('chat.citations', [])
            ->assertJsonPath('chat.suggestions.0.term', 'pisko')
            ->assertJsonPath('chat.suggestions.0.suggestions.0', 'psikologi');
    }

    public function test_search_falls_back_to_keywords_when_the_embedder_is_down(): void
    {
        config(['services.embeddings.enabled' => true]);
        Http::fake(fn () => Http::response('down', 500));

        $document = $this->document('Officers receive fourteen days of annual leave every year.');
        $this->assertFalse(app(EmbeddingService::class)->index($document));

        $results = app(DocumentSearchService::class)->search('annual leave days', collect([$document->fresh()]));

        $this->assertCount(1, $results);
    }
}
