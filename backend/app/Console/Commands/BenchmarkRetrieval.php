<?php

namespace App\Console\Commands;

use App\Models\Document;
use App\Services\DocumentSearchService;
use App\Services\EmbeddingService;
use App\Services\StarterDocuments;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;

/**
 * Measures retrieval on the sample documents, keyword against hybrid search.
 * Works entirely in memory: no database rows are read or written.
 */
class BenchmarkRetrieval extends Command
{
    protected $signature = 'asal:benchmark {--details : Show the rank found for every question}';

    protected $description = 'Compare keyword and hybrid retrieval on the sample documents';

    public function handle(StarterDocuments $starter, DocumentSearchService $search, EmbeddingService $embedder): int
    {
        $questions = require database_path('benchmarks/retrieval.php');
        $documents = collect($starter->all())->values()->map(function (array $item, int $index) {
            $document = new Document(['title' => $item['title'], 'original_name' => $item['file'], 'extracted_text' => trim($item['text'])]);
            $document->id = $index + 1;

            return $document;
        });

        $configured = (bool) config('services.embeddings.enabled');

        config(['services.embeddings.enabled' => false]);
        $runs = ['Keyword' => $this->measure($search, $documents, $questions)];

        config(['services.embeddings.enabled' => $configured]);
        $hybrid = $configured ? $this->hybrid($search, $embedder, $documents, $questions) : null;

        if ($hybrid) {
            $runs['Hybrid'] = $hybrid;
        } else {
            $this->warn($configured
                ? 'Hybrid skipped: the embedding service did not answer every request (see the log).'
                : 'Hybrid skipped: set EMBEDDINGS_ENABLED=true and an embedding service to compare.');
        }

        $this->report($runs, $questions);

        return self::SUCCESS;
    }

    /** Returns null unless every embedding call succeeds, so a partial outage is never reported as a hybrid score. */
    private function hybrid(DocumentSearchService $search, EmbeddingService $embedder, Collection $documents, array $questions): ?array
    {
        $failed = false;
        Log::listen(function ($message) use (&$failed) {
            $failed = $failed || str_starts_with($message->message, 'Embeddings unavailable');
        });

        foreach ($documents as $document) {
            $document->embeddings = $embedder->embed($search->chunks($document)->pluck('chunk')->all());

            if ($document->embeddings === null) {
                return null;
            }
        }

        $ranks = $this->measure($search, $documents, $questions);

        return $failed ? null : $ranks;
    }

    /**
     * For each question: the rank (1-6) of the expected document, 0 if missing.
     * For off-topic questions: the number of passages returned (0 is correct).
     */
    private function measure(DocumentSearchService $search, Collection $documents, array $questions): array
    {
        return array_map(function (array $question) use ($search, $documents) {
            [, $text, $expected] = $question;
            $citations = $search->search($text, $documents);

            if ($expected === null) {
                return count($citations);
            }

            $id = $documents->firstWhere('original_name', $expected)->id;
            $position = collect($citations)->search(fn (array $citation) => $citation['document_id'] === $id);

            return $position === false ? 0 : $position + 1;
        }, $questions);
    }

    private function report(array $runs, array $questions): void
    {
        $kinds = collect($questions)->pluck(0)->unique()->reject(fn (string $kind) => $kind === 'off-topic');
        $answerable = collect($questions)->filter(fn (array $question) => $question[2] !== null);
        $offTopic = collect($questions)->filter(fn (array $question) => $question[2] === null);
        $rows = [];

        foreach ($kinds as $kind) {
            $keys = $answerable->filter(fn (array $question) => $question[0] === $kind)->keys();
            $rows[] = array_merge(["Top result correct: $kind"], array_map(
                fn (array $ranks) => $keys->filter(fn (int $key) => $ranks[$key] === 1)->count().' / '.$keys->count(),
                array_values($runs),
            ));
        }

        $keys = $answerable->keys();

        foreach ([1, 3] as $depth) {
            $rows[] = array_merge(["Hit@$depth (all answerable)"], array_map(
                fn (array $ranks) => $keys->filter(fn (int $key) => $ranks[$key] >= 1 && $ranks[$key] <= $depth)->count().' / '.$keys->count(),
                array_values($runs),
            ));
        }

        $rows[] = array_merge(['MRR (top 6)'], array_map(
            fn (array $ranks) => number_format($keys->avg(fn (int $key) => $ranks[$key] ? 1 / $ranks[$key] : 0), 2),
            array_values($runs),
        ));
        $rows[] = array_merge(['Off-topic correctly empty'], array_map(
            fn (array $ranks) => $offTopic->keys()->filter(fn (int $key) => $ranks[$key] === 0)->count().' / '.$offTopic->count(),
            array_values($runs),
        ));

        $this->table(array_merge(['Measure'], array_keys($runs)), $rows);

        if ($this->option('details')) {
            $this->table(
                array_merge(['Question'], array_map(fn (string $name) => "$name rank", array_keys($runs))),
                collect($questions)->map(fn (array $question, int $key) => array_merge(
                    [$question[1]],
                    array_map(fn (array $ranks) => $question[2] === null ? $ranks[$key].' returned' : ($ranks[$key] ?: 'missed'), array_values($runs)),
                ))->all(),
            );
        }
    }
}
