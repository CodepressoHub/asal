<?php

namespace App\Services;

use App\Models\Document;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class DocumentSearchService
{
    public function isOverviewQuestion(string $question): bool
    {
        $question = preg_replace('/[*_`\x{2019}]/u', '', trim($question));

        if (preg_match("/\\bwhat(?:'s|s| is)\\s+(?:this|the|my)\\s+(?:file|document)\\s*\\??\\s*$/iu", $question) === 1) {
            return true;
        }

        return preg_match('/\b(?:file|document|dokumen|fail)\b/iu', $question) === 1
            && preg_match('/\b(?:about|summari[sz]e|summary|overview|tentang|ringkasan|ringkaskan)\b/iu', $question) === 1;
    }

    public function search(string $question, Collection $documents, int $limit = 6): array
    {
        $overview = $this->isOverviewQuestion($question);
        $normalizedQuestion = Str::lower(trim(preg_replace('/\s+/', ' ', $question)));
        $stopWords = collect([
            'the', 'and', 'for', 'from', 'with', 'what', 'when', 'where', 'which', 'who',
            'how', 'many', 'much', 'long', 'are', 'was', 'were', 'does', 'this', 'that',
            'aws', 'berapa', 'apakah', 'adalah', 'dalam', 'untuk', 'dari', 'yang', 'dan',
        ]);
        $terms = collect(preg_split('/[^\pL\pN]+/u', $normalizedQuestion))
            ->filter(fn (string $term) => mb_strlen($term) >= 3)
            ->reject(fn (string $term) => $stopWords->contains($term))
            ->unique()
            ->values();
        $minimumMatches = $terms->count() >= 2 ? 2 : 1;
        $embedder = app(EmbeddingService::class);
        $questionVector = $overview ? null : ($embedder->embed([$question])[0] ?? null);
        $minSimilarity = (float) config('services.embeddings.min_similarity');

        return $documents
            ->flatMap(function (Document $document) use ($overview, $normalizedQuestion, $terms, $questionVector, $embedder) {
                $sources = $this->chunks($document);

                if ($overview) {
                    $sources = $sources->take(3);
                }

                return $sources->map(function (array $source, int $index) use ($document, $normalizedQuestion, $terms, $questionVector, $embedder) {
                    $chunk = $source['chunk'];
                    $lower = Str::lower($chunk);
                    $matchedTerms = $terms->filter(fn (string $term) => str_contains($lower, $term))->count();
                    $score = $terms->sum(fn (string $term) => substr_count($lower, $term))
                        + ($matchedTerms * 2)
                        + (str_contains($lower, $normalizedQuestion) ? 8 : 0);

                    $vector = $document->embeddings[$index] ?? null;
                    $similarity = ($questionVector && $vector) ? $embedder->cosine($questionVector, $vector) : 0.0;
                    $score += $similarity * 10;

                    return [
                        'document_id' => $document->id,
                        'document_title' => $document->title,
                        'chunk' => Str::limit(trim(preg_replace('/\s+/', ' ', $chunk)), 900),
                        'chunk_index' => $index,
                        'page' => $source['page'],
                        'line_start' => $source['line_start'],
                        'score' => $score,
                        'matched_terms' => $matchedTerms,
                        'similarity' => $similarity,
                    ];
                });
            })
            ->filter(fn (array $result) => $overview || $result['matched_terms'] >= $minimumMatches || $result['similarity'] >= $minSimilarity)
            ->when(! $overview, fn (Collection $results) => $results->sortByDesc('score'))
            ->take($limit)
            ->map(function (array $result) {
                unset($result['matched_terms'], $result['similarity']);

                return $result;
            })
            ->values()
            ->all();
    }

    /**
     * "Did you mean…": for question words that appear nowhere in the documents, suggest the
     * closest real words from those documents (typos, swapped letters, cut-off words).
     * Example: "pisko" -> "psikologi". Runs only when a search found nothing.
     *
     * @return array<int, array{term: string, suggestions: string[]}>
     */
    public function suggest(string $question, Collection $documents, int $maxTerms = 3, int $perTerm = 3): array
    {
        $terms = collect(preg_split('/[^\pL]+/u', Str::lower($question)))
            ->filter(fn (string $term) => mb_strlen($term) >= 4)
            ->unique()
            ->take(8);

        if ($terms->isEmpty()) {
            return [];
        }

        $vocabulary = $this->vocabulary($documents);
        $out = [];

        foreach ($terms as $term) {
            if (isset($vocabulary[$term])) {
                continue; // a real word in your documents, so not a typo
            }

            $length = mb_strlen($term);
            $limit = $length >= 8 ? 2 : 1;
            $matches = [];

            foreach ($vocabulary as $word => $count) {
                $word = (string) $word;
                $wordLength = mb_strlen($word);
                $score = abs($wordLength - $length) <= 2 ? $this->distance($term, $word) : PHP_INT_MAX;

                // A cut-off word: compare against the same-length start of a longer word.
                if ($wordLength > $length) {
                    $score = min($score, $this->distance($term, mb_substr($word, 0, $length)) + 0.5);
                }

                if ($score <= $limit + 0.5 && ($score <= $limit || $length >= 4)) {
                    $matches[] = [$score, $count, $word];
                }
            }

            usort($matches, fn (array $a, array $b) => [$a[0], $b[1]] <=> [$b[0], $a[1]]);
            $words = array_slice(array_column($matches, 2), 0, $perTerm);

            if ($words) {
                $out[] = ['term' => $term, 'suggestions' => $words];
            }

            if (count($out) >= $maxTerms) {
                break;
            }
        }

        return $out;
    }

    /** @return array<string, int> lower-case words (4+ letters) in the documents, with how often they occur */
    private function vocabulary(Collection $documents): array
    {
        $vocabulary = [];

        foreach ($documents as $document) {
            $words = Cache::remember(
                'vocab.'.$document->id.'.'.$document->updated_at?->timestamp,
                now()->addDay(),
                function () use ($document) {
                    $text = preg_replace('/\[\[PAGE:\d+]]/', ' ', (string) $document->extracted_text);
                    $counts = array_count_values(array_filter(
                        preg_split('/[^\pL]+/u', Str::lower($text)),
                        fn (string $word) => mb_strlen($word) >= 4,
                    ));
                    arsort($counts);

                    return array_slice($counts, 0, 5000, true);
                },
            );

            foreach ($words as $word => $count) {
                $vocabulary[$word] = ($vocabulary[$word] ?? 0) + $count;
            }
        }

        return $vocabulary;
    }

    /** Edit distance where swapping two neighbouring letters counts as one mistake (optimal string alignment). */
    private function distance(string $a, string $b): int
    {
        $a = mb_str_split($a);
        $b = mb_str_split($b);
        $n = count($a);
        $m = count($b);
        $d = [];

        for ($i = 0; $i <= $n; $i++) {
            $d[$i][0] = $i;
        }
        for ($j = 0; $j <= $m; $j++) {
            $d[0][$j] = $j;
        }

        for ($i = 1; $i <= $n; $i++) {
            for ($j = 1; $j <= $m; $j++) {
                $cost = $a[$i - 1] === $b[$j - 1] ? 0 : 1;
                $d[$i][$j] = min($d[$i - 1][$j] + 1, $d[$i][$j - 1] + 1, $d[$i - 1][$j - 1] + $cost);

                if ($i > 1 && $j > 1 && $a[$i - 1] === $b[$j - 2] && $a[$i - 2] === $b[$j - 1]) {
                    $d[$i][$j] = min($d[$i][$j], $d[$i - 2][$j - 2] + 1);
                }
            }
        }

        return $d[$n][$m];
    }

    public function chunks(Document $document): Collection
    {
        $text = trim($document->extracted_text ?: '');
        $segments = preg_split('/(?=\[\[PAGE:\d+]])/', $text, -1, PREG_SPLIT_NO_EMPTY);
        $lineCursor = 1;
        $chunks = collect();

        foreach ($segments ?: [$text] as $segment) {
            preg_match('/^\[\[PAGE:(\d+)]]\s*/', $segment, $pageMatch);
            $page = isset($pageMatch[1]) ? (int) $pageMatch[1] : null;
            $content = preg_replace('/^\[\[PAGE:\d+]]\s*/', '', $segment) ?? $segment;
            $words = collect(preg_split('/\s+/u', trim($content)))->filter()->values();

            if ($words->isEmpty()) {
                continue;
            }

            $windowSize = 60;
            $step = 45;

            for ($offset = 0; $offset < $words->count(); $offset += $step) {
                $chunk = $words->slice($offset, $windowSize)->implode(' ');
                if ($chunk !== '') {
                    $chunks->push([
                        'chunk' => $chunk,
                        'page' => $page,
                        'line_start' => $lineCursor + substr_count(
                            $words->slice(0, $offset)->implode(' '),
                            "\n",
                        ),
                    ]);
                }
            }

            $lineCursor += substr_count($content, "\n") + 1;
        }

        return $chunks;
    }
}
