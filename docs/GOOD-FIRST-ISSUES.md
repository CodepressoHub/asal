# Good first issues

[Back to the README](../README.md)

Starter tasks drawn from the [roadmap](ROADMAP.md). Paths are relative to the
repository root. Run the checks in [CONTRIBUTING.md](../CONTRIBUTING.md) before a PR.

| # | Title | Difficulty |
| --- | --- | --- |
| 1 | Add more benchmark questions | Easy |
| 2 | Add Ollama and `EMBEDDINGS_*` to docker-compose | Easy |
| 3 | Publish hybrid benchmark numbers | Easy |
| 4 | Add a re-index command | Medium |
| 5 | Add Recall@K and Precision@K to the benchmark | Medium |
| 6 | Add a metadata filter to search (document type, date) | Medium |
| 7 | Password reset flow | Medium |
| 8 | Heading-aware chunking experiment | Hard |

## 1. Add more benchmark questions
- **Why:** 24 questions is a thin baseline; more cases make results more trustworthy.
- **Files:** `backend/database/benchmarks/retrieval.php`
- **Notes:** write new questions without tuning them to the scorer; keep `php artisan test` green.

## 2. Add Ollama and `EMBEDDINGS_*` to docker-compose
- **Why:** semantic search currently needs manual setup outside Docker (roadmap: Operations).
- **Files:** `docker-compose.yml`, `docs/SETUP.md`, `backend/.env.example`
- **Notes:** keep embeddings off by default so the quick start still needs no AI.

## 3. Publish hybrid benchmark numbers
- **Why:** the README only shows keyword results.
- **Files:** `docs/EVALUATION.md`, `README.md`
- **Notes:** run `php artisan asal:benchmark` with embeddings on; report the model, endpoint type and date.

## 4. Add a re-index command
- **Why:** changing the embedding model leaves old vectors in place (roadmap: Search quality).
- **Files:** new command in `backend/app/Console/Commands/`, `backend/app/Services/EmbeddingService.php` (`index()`), a feature test
- **Notes:** loop over ready documents and call `index()`; report failures.

## 5. Add Recall@K and Precision@K to the benchmark
- **Why:** roadmap item 8; currently only top-1, Hit@K and MRR.
- **Files:** `backend/app/Console/Commands/BenchmarkRetrieval.php` (`report()`), `backend/tests/Feature/BenchmarkTest.php`, `docs/EVALUATION.md`
- **Notes:** the benchmark has one expected document per question, so define the metrics clearly in the docs.

## 6. Add a metadata filter to search
- **Why:** roadmap item 9 lists filters such as document type and date.
- **Files:** `backend/app/Services/DocumentSearchService.php`, `backend/app/Http/Controllers/Api/ChatController.php`, `backend/tests/Feature/DocumentAssistantTest.php`
- **Notes:** the controller already filters by `document_ids`; follow that pattern and keep organisation scoping intact.

## 7. Password reset flow
- **Why:** roadmap item 2 (Account lifecycle); the README lists it as a known gap.
- **Files:** `backend/routes/api.php`, a new controller in `backend/app/Http/Controllers/Api/`, frontend sign-in screen in `frontend/src/`
- **Notes:** rate limit it and do not reveal whether an email exists. Add tests.

## 8. Heading-aware chunking experiment
- **Why:** roadmap item 10 suggests chunking along headings instead of fixed 60-word windows.
- **Files:** `backend/app/Services/DocumentSearchService.php` (`chunks()`), `backend/tests/Feature/`
- **Notes:** measure with `asal:benchmark` before and after; only keep it if it helps. Chunk order must stay aligned with stored embeddings.
