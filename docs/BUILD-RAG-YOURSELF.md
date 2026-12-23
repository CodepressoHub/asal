# Build a RAG app yourself: a tour of Asal's code

[Back to the README](../README.md)

This walks through each stage of retrieval-augmented generation (RAG) and shows
where Asal does it. Everything below points at real code in `backend/app/`.
Asal is a proof of concept, so the choices are simple on purpose: easy to read,
not tuned for scale.

```text
Upload -> Extract -> Chunk -> Embed (optional) -> Retrieve -> Generate -> Cite
```

## 1. Extraction

File: `backend/app/Services/DocumentTextExtractor.php`, method `extract()`.

It picks a reader by MIME type: PDF (`smalot/pdfparser`), DOCX (`phpoffice/phpword`)
or plain text. Then `normalize()` strips invalid UTF-8 and control characters.

Two details worth copying:

- **Page markers.** Each PDF page is written as `[[PAGE:3]]` followed by its text.
  That marker is how a page number survives all the way to the citation.
- **OCR fallback.** A page counts as scanned when it has no text, or under 100
  characters plus an image (and it is within the first 30 pages). Those pages are
  rendered with `pdftoppm` and read with `tesseract` (`-l ind+eng`). The OCR text
  is kept only if it is longer than what the parser found.

Upload handling lives in `DocumentController::extractText()`: on success the
document becomes `ready` (or `needs_review` if no text came out), then it is indexed.

## 2. Chunking

File: `backend/app/Services/DocumentSearchService.php`, method `chunks()`.

The text is split on the `[[PAGE:n]]` markers, then each page is cut into
**60-word windows that move forward 45 words at a time** (so neighbouring chunks
overlap by 15 words):

```php
$windowSize = 60;
$step = 45;
for ($offset = 0; $offset < $words->count(); $offset += $step) {
    $chunk = $words->slice($offset, $windowSize)->implode(' ');
    // stored with 'page' and 'line_start'
}
```

Each chunk keeps its `page` and a `line_start`. Chunks are computed on the fly
from `extracted_text`; they are not stored as separate rows. The fixed window is
the simplest option. Splitting along headings is on the [roadmap](ROADMAP.md).

## 3. Embeddings (optional)

File: `backend/app/Services/EmbeddingService.php`.

- `embed(array $texts)` calls any OpenAI-compatible `/embeddings` endpoint
  (batches of 16). Settings: `EMBEDDINGS_ENABLED`, `EMBEDDINGS_BASE_URL`,
  `EMBEDDINGS_MODEL` (default `bge-m3`). It returns `null` on any failure, so
  search quietly falls back to keywords.
- `index(Document $document)` embeds every chunk and saves the vectors in the
  document's `embeddings` column (one vector per chunk, matched by chunk index).
- `cosine($a, $b)` is cosine similarity in plain PHP. There is no vector
  database; that is fine for a few documents and would be the first thing to
  replace at scale (see the roadmap).

Embeddings are off by default, so the app runs with no AI service at all.

## 4. Hybrid retrieval

File: `DocumentSearchService::search()`.

For every chunk of every document the user may see, one score is built from:

| Part | How it is computed |
| --- | --- |
| Term hits | count of each question term (3+ letters, minus a small stop-word list) inside the chunk |
| Term coverage | `+2` for each distinct term that appears |
| Exact phrase | `+8` if the whole question appears in the chunk |
| Meaning | `+ similarity * 10`, where similarity is cosine between the question vector and the chunk vector (0 when embeddings are off) |

A chunk is kept if it matches at least 2 terms (1 if the question has only one
term) **or** its similarity is at least `EMBEDDINGS_MIN_SIMILARITY` (default
0.42). Results are sorted by score and the top 6 are returned. An off-topic
question therefore returns nothing, rather than the least-bad chunk.

"Overview" questions ("what is this file about?") skip scoring and use the first
three chunks of the one selected document (`isOverviewQuestion()`).

When nothing is found, `suggest()` offers "did you mean" words from the
documents' own vocabulary using an edit distance that treats a swapped pair of
letters as one mistake.

This is a hand-written keyword score plus cosine, not BM25, and the two parts
are added rather than rank-fused. See the roadmap for what to try next.

## 5. Answer generation

File: `backend/app/Services/AiAnswerService.php`, method `answer()`.

The retrieved chunks are numbered `[1]`, `[2]`... and sent to a chat-completions
endpoint with this system instruction:

> You answer using only the supplied document excerpts. If the answer is not in
> the excerpts, say you could not find it. Include concise source references like [1].

Temperature is 0.2. With no `OPENAI_API_KEY`, or if the request fails, it uses
`localAnswer()` instead: no model, it picks the best-matching sentence from the
top passage and quotes it with `[1]`. That keeps the demo useful offline and
keeps the retrieval stage testable on its own.

The controller that ties it together is `ChatController::store()`:
filter documents (approved and `ready` only), `search()`, `answer()`, save.

## 6. Citations

Each search result carries `document_id`, `document_title`, `chunk` (first 900
characters), `chunk_index`, `page` and `line_start`. `ChatController` stores that
array on the chat message as `citations`, so the answer's `[1]` always maps to a
saved passage. The React app (`frontend/src/components/ReadingRoom.jsx` and
`Finding.jsx`) shows the passage next to the original PDF page.

Citations show where the answer came from. They do not prove the model used the
passage correctly, so a human still has to check.

## Try it yourself

1. Run the app ([Setup](SETUP.md)) and ask something with no AI key: you see the
   retrieval stage on its own.
2. Run `php artisan asal:benchmark --details` in `backend/` and see which
   questions miss ([Evaluation](EVALUATION.md)).
3. Change the window size in `chunks()` and re-run the benchmark.
4. Enable embeddings and compare.
