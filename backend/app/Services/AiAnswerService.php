<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class AiAnswerService
{
    public function answer(string $question, array $citations): array
    {
        if (blank(config('services.openai.key'))) {
            return $this->localAnswer($question, $citations);
        }

        $context = collect($citations)
            ->map(fn (array $citation, int $index) => '['.($index + 1).'] '.$citation['document_title'].":\n".$citation['chunk'])
            ->implode("\n\n");

        try {
            $response = Http::withToken(config('services.openai.key'))
                ->timeout(45)
                ->post(rtrim(config('services.openai.base_url'), '/').'/chat/completions', [
                    'model' => config('services.openai.model'),
                    'temperature' => 0.2,
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'You answer using only the supplied document excerpts. If the answer is not in the excerpts, say you could not find it. Include concise source references like [1].',
                        ],
                        [
                            'role' => 'user',
                            'content' => "Question: {$question}\n\nDocument excerpts:\n{$context}",
                        ],
                    ],
                ]);
        } catch (ConnectionException $exception) {
            report($exception);
            $response = null;
        }

        if (! $response || $response->failed()) {
            return $this->localAnswer($question, $citations, 'The AI request failed, so this answer used local retrieval.');
        }

        $payload = $response->json();

        return [
            'answer' => data_get($payload, 'choices.0.message.content', 'No answer was returned.'),
            'provider' => 'openai',
            'tokens_used' => (int) data_get($payload, 'usage.total_tokens', 0),
        ];
    }

    private function localAnswer(string $question, array $citations, ?string $prefix = null): array
    {
        if (empty($citations)) {
            return [
                'answer' => 'I could not find the requested information for "'.trim($question).'" in the selected approved documents. The document may not include that detail.',
                'provider' => 'local',
                'tokens_used' => 0,
            ];
        }

        $best = $citations[0];
        if (app(DocumentSearchService::class)->isOverviewQuestion($question)) {
            $answer = $this->localOverview($citations);
        } else {
            $answer = 'From '.$best['document_title'].': "'.$this->bestSentence($question, $best['chunk']).'" [1]';
        }

        if ($prefix) {
            $answer = $prefix."\n\n".$answer;
        }

        return [
            'answer' => $answer,
            'provider' => 'local',
            'tokens_used' => 0,
        ];
    }

    private function localOverview(array $citations): string
    {
        $text = collect($citations)->take(3)->pluck('chunk')->implode(' ');
        $text = trim(preg_replace('/\s*\|\s*/u', ' ', $text));

        if (preg_match('/\b(?:PERKARA|SUBJECT)\s*:\s*(.+?)(?=\.|\b(?:YBrs|Dear|Dengan|Tarikh|Date|Tempat|Venue)\b|$)/iu', $text, $match)) {
            $subject = trim(preg_replace('/\s+[a-z]\s*$/iu', '', $match[1]), ' .,:;');
            $summary = Str::ucfirst(Str::lower(Str::limit($subject, 220))).'. [1]';

            preg_match_all('/\b(?:Tarikh|Date)\s*:\s*(.+?)(?=\b(?:Tempat|Venue|Location)\s*:|\b\d+[.,]\s|$)/iu', $text, $dates);
            preg_match('/\b(?:Tempat|Venue|Location)\s*:\s*(.+?)(?=\b\d+[.,]\s|$)/iu', $text, $place);
            if ($dates[1] && isset($place[1])) {
                $date = Str::limit(trim(end($dates[1]), ' .,:;'), 100);
                $venue = Str::limit(trim($place[1], ' .,:;'), 100);
                $sourceIndex = collect($citations)->search(fn (array $citation) => str_contains($citation['chunk'], $date)
                    && str_contains($citation['chunk'], $venue));

                if ($sourceIndex !== false) {
                    $summary .= ' Date: '.$date.'. Venue: '.$venue.'. ['.($sourceIndex + 1).']';
                }
            }

            return 'Summary: '.$summary;
        }

        $sentences = collect(preg_split('/(?<=[.!?])\s+/u', $text))
            ->map(fn (string $sentence) => trim($sentence))
            ->filter(fn (string $sentence) => mb_strlen($sentence) >= 25)
            ->take(2)
            ->implode(' ');

        return 'Summary: '.Str::limit($sentences ?: $citations[0]['chunk'], 350).' [1]';
    }

    private function bestSentence(string $question, string $chunk): string
    {
        $terms = collect(preg_split('/[^\pL\pN]+/u', Str::lower($question)))
            ->filter(fn (string $term) => mb_strlen($term) >= 3)
            ->unique();

        return collect(preg_split('/(?<=[.!?])\s+|\n+/u', $chunk))
            ->map(fn (string $sentence) => trim($sentence))
            ->filter()
            ->sortByDesc(function (string $sentence) use ($terms) {
                $lower = Str::lower($sentence);

                return $terms->sum(fn (string $term) => str_contains($lower, $term) ? 1 : 0);
            })
            ->map(fn (string $sentence) => Str::limit($sentence, 300))
            ->first() ?? Str::limit($chunk, 300);
    }
}
