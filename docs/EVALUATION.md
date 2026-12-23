# Evaluation

[Back to the README](../README.md)

Asal ships a small retrieval benchmark so changes to chunking or scoring can be
measured instead of guessed.

## Run it

```bash
cd backend
php artisan asal:benchmark            # summary table
php artisan asal:benchmark --details  # rank found for every question
```

It runs in memory over the five fictional sample documents
(`App\Services\StarterDocuments`). No database rows are read or written.

- **Keyword** run: embeddings are forced off.
- **Hybrid** run: only happens if `EMBEDDINGS_ENABLED=true` and the embedding
  service answers every request. If any call fails, the hybrid column is skipped
  rather than reporting a partial result.

## What it measures

For each answerable question, the rank (1 to 6) of the expected document among
the returned passages. The table reports:

- top result correct, per question type
- Hit@1 and Hit@3 over all answerable questions
- MRR (mean reciprocal rank, top 6)
- off-topic questions that correctly return nothing

It checks the **document**, not the exact passage, and it measures **retrieval
only**. It does not score the generated answer.

## Current results (keyword only)

24 questions: 20 answerable, 4 off-topic.

| Measure | Keyword only |
| --- | --- |
| Right document ranked first (20 answerable questions) | 11 / 20 |
| Malay, same wording as the document | 5 / 5 |
| Malay, reworded | 4 / 6 |
| Short queries | 2 / 2 |
| English questions about Malay documents | 0 / 7 |
| Unrelated questions correctly returning nothing | 4 / 4 |

Hybrid numbers are not published because they need an embedding service to be
run. Run it yourself and open a PR with your results and setup.

## Add questions

Edit `backend/database/benchmarks/retrieval.php`. Each entry is:

```php
['kind', 'the question', 'expected-file.pdf'],   // answerable
['off-topic', 'the question', null],              // nothing should match
```

`kind` groups the table rows (`wording`, `paraphrase`, `english`, `short`,
`off-topic` so far); a new kind becomes a new row. The file name must be one of
the sample documents. Do not reword a question just to make a score go up.
`backend/tests/Feature/BenchmarkTest.php` covers the command; run
`php artisan test` after changes.

## Honest caveats

- **Small.** 24 questions over 5 documents is a baseline, not a statistic.
- **Self-written.** The questions were written by the project, and the
  documents are fictional and short, so scores will not transfer to real corpora.
- **Retrieval only.** Faithfulness and answer relevance are not measured yet.
- **Keyword weakness is expected.** English questions over Malay documents score
  0 / 7 without embeddings because few words overlap; that is the case semantic
  search is meant to help, but it is not measured here yet.
- **No significance testing.** One question flipping changes the table visibly.

Larger evaluation (Precision@K, Recall@K, answer scoring) is on the
[roadmap](ROADMAP.md).
