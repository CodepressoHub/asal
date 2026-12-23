<?php

namespace App\Services;

use App\Models\Document;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Semantic search support. Talks to any OpenAI-compatible /embeddings endpoint,
 * either local (Ollama, the default: passages stay on your server) or hosted
 * (passages and questions are sent to that provider).
 * Every failure is swallowed so search silently falls back to keyword ranking.
 */
class EmbeddingService
{
    public function enabled(): bool
    {
        return (bool) config('services.embeddings.enabled');
    }

    /** @param  string[]  $texts  @return array<int, float[]>|null  null when unavailable */
    public function embed(array $texts): ?array
    {
        if (! $this->enabled() || $texts === []) {
            return null;
        }

        $vectors = [];

        try {
            foreach (array_chunk($texts, 16) as $batch) {
                $response = Http::withToken(config('services.embeddings.key') ?: 'ollama')
                    ->timeout((int) config('services.embeddings.timeout'))
                    ->post(rtrim(config('services.embeddings.base_url'), '/').'/embeddings', [
                        'model' => config('services.embeddings.model'),
                        'input' => array_values($batch),
                    ])
                    ->throw();

                foreach ($response->json('data') as $row) {
                    $vectors[] = array_map('floatval', $row['embedding']);
                }
            }
        } catch (\Throwable $exception) {
            Log::warning('Embeddings unavailable, using keyword search: '.$exception->getMessage());

            return null;
        }

        return count($vectors) === count($texts) ? $vectors : null;
    }

    /** Embed every passage of a document and store the vectors. Returns false if unavailable. */
    public function index(Document $document): bool
    {
        $chunks = app(DocumentSearchService::class)->chunks($document)->pluck('chunk')->all();
        $vectors = $this->embed($chunks);

        $document->update(['embeddings' => $vectors]);

        return $vectors !== null;
    }

    public function cosine(array $a, array $b): float
    {
        $dot = $normA = $normB = 0.0;

        foreach ($a as $i => $value) {
            $other = $b[$i] ?? 0.0;
            $dot += $value * $other;
            $normA += $value ** 2;
            $normB += $other ** 2;
        }

        return $normA > 0 && $normB > 0 ? $dot / (sqrt($normA) * sqrt($normB)) : 0.0;
    }
}
