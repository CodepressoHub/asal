# How Asal works

[Back to the README](../README.md)

## How AI Is Used

Asal uses a retrieval-augmented generation (RAG) workflow. The application does
not train or fine-tune a model on uploaded documents. Instead, it extracts text,
finds the passages most relevant to a question, and supplies only those passages
to the configured language model.

```text
Upload document
    |
    v
Extract and normalize text
    |
    v
Split text into overlapping passages
    |
    v
Score passages against the question
    |
    v
Send the best passages to the AI model
    |
    v
Return an answer with document citations
```

### AI and Document Modules

| Module | Responsibility |
| --- | --- |
| `DocumentTextExtractor` | Extracts text from PDF, DOCX, and TXT files and normalizes it to valid UTF-8. |
| `DocumentSearchService` | Splits extracted text into overlapping chunks, scores keyword matches (plus semantic similarity when enabled), and returns the six most relevant passages. |
| `EmbeddingService` | Optional. Embeds passages and questions through an OpenAI-compatible endpoint (local Ollama by default, or hosted) and computes cosine similarity. Fails soft. |
| `OrganisationController` | Organisation usage against plan limits, and team member listing and creation for admins. |
| `AiAnswerService` | Builds the grounded prompt, calls an OpenAI-compatible chat completion API, or generates a local retrieval answer. |
| `ChatController` | Selects accessible ready documents, coordinates retrieval and answering, and stores the question, answer, citations, provider, and token usage. |
| `DocumentController` | Validates uploads, manages extraction status, approvals, preview access, reprocessing, and deletion. |
| React frontend | Lets users select documents, ask questions, inspect citations, open the source page, and review answer history. |

The main backend files are:

- `backend/app/Services/DocumentTextExtractor.php`
- `backend/app/Services/DocumentSearchService.php`
- `backend/app/Services/AiAnswerService.php`
- `backend/app/Http/Controllers/Api/ChatController.php`

### 1. Text Extraction

Supported uploads are PDF, DOCX, and TXT files up to 10 MB.

- Text PDFs are parsed with `smalot/pdfparser`.
- Scanned PDFs fall back to OCR using Poppler and Tesseract with English and
  Indonesian language data.
- OCR processes up to the first 30 PDF pages at 180 DPI.
- DOCX files are read with `phpoffice/phpword`.
- TXT files are read directly.
- Extracted content is scrubbed and normalized as UTF-8 before it is stored.
- PDF page markers are retained so citations can open the matching page.

A document moves through `processing`, `ready`, `needs_review`, or `failed`
states. Only documents in the `ready` state are included when answering.

### 2. Retrieval

The current retrieval module is deliberately lightweight and runs inside
Laravel without a vector database:

- Document text is divided into 60-word chunks.
- Consecutive chunks overlap by 15 words because the next window starts after
  45 words.
- Common English and Indonesian stop words are removed from the question.
- Chunks are scored using matched query terms, term frequency, and an exact
  normalized-question bonus.
- Questions with two or more useful terms require at least two matching terms.
- Up to six highest-scoring passages are returned as citations.
- Each citation records the document ID, title, passage, chunk index, page, and
  approximate starting line.

#### Semantic (meaning-based) search: opt-in

When `EMBEDDINGS_ENABLED=true`, every passage is also converted to an embedding
vector at upload time (stored on the document), and each question is embedded at
query time. A passage is returned if it matches enough keywords **or** its cosine
similarity to the question reaches `EMBEDDINGS_MIN_SIMILARITY` (default `0.42`),
and the similarity is added to the ranking score. This is a hybrid of lexical and
semantic search, so "leave for staff hurt while on duty" finds the *Kemudahan
Cuti Kecederaan* circular even though they share no words.

- Default provider is a **local Ollama** (`bge-m3`, multilingual): no API key
  and passages stay on your server. Any OpenAI-compatible `/embeddings`
  endpoint also works via `EMBEDDINGS_BASE_URL` and `EMBEDDINGS_API_KEY`, but
  then passages and questions are sent to that provider.
- If the embedder is off, unreachable or returns an error, search silently
  falls back to the keyword behaviour above. Nothing breaks.
- Vectors are compared in PHP (no vector database), which is fine for hundreds
  of documents but would need a vector index at larger scale.
- **Use a multilingual model.** In earlier testing on a set of Malay circulars,
  `nomic-embed-text` (English-centric) ranked an unrelated query above genuine
  ones, while `bge-m3` ranked all 6 relevant English and Malay questions to the
  correct circular and scored unrelated queries near 0.36. Tune
  `EMBEDDINGS_MIN_SIMILARITY` if you change the model.

The project still does not use a vector database, reranker, or a framework such
as LangChain.

### 3. AI Answer Generation

When `OPENAI_API_KEY` is configured, `AiAnswerService` sends a request to:

```text
POST {OPENAI_BASE_URL}/chat/completions
```

The default model configured by this repository is:

```text
gpt-4o-mini
```

The model is configurable through `OPENAI_MODEL`; it is not hard-coded into the
service. `OPENAI_BASE_URL` also makes the integration compatible with services
that implement the OpenAI chat completions request format.

The request uses:

- A system instruction requiring answers to use only supplied excerpts.
- The user's question.
- Numbered document passages such as `[1]`, `[2]`, and `[3]`.
- `temperature: 0.2` for more focused, repeatable answers.
- A 45-second HTTP timeout.

The system prompt instructs the model to say that the information could not be
found when the supplied passages do not contain an answer. It also asks for
concise source references such as `[1]`. The API's reported total token usage is
stored with the chat record for traceability.

The application sends only the retrieved passages and question in the model
request, rather than sending every complete document. However, those passages
may still contain sensitive information, so production deployments should
review the selected AI provider's privacy, retention, and data-processing terms.

### 4. Local Fallback

Asal remains usable without a paid AI API:

- If no API key is configured, the highest-ranked passage is used to construct
  a local answer.
- The local module selects the sentence with the strongest question-term match.
- If the OpenAI request fails, Asal returns the same local retrieval answer and
  clearly states that the external request failed.
- If retrieval finds no matching passage, the response says that the requested
  information could not be found.

The local fallback is deterministic extraction and ranking, not a generative AI
model. Its provider is recorded as `local`, and its token usage is `0`.

### 5. Citations and History

Every answer stores the retrieved citations alongside the question and answer.
The frontend can open a citation, preview its source passage, and open a PDF at
the cited page. The latest 200 questions for the signed-in user are listed in a
table on the History page, where they can be searched, sorted, filtered by date,
re-asked, exported as CSV or deleted. Deleting hides a question but keeps the row
(a soft delete), so it still counts toward the monthly question limit. Each
record includes:

- The original question and generated answer
- The provider used: `openai` or `local`
- Retrieved document IDs and citation metadata
- Token usage reported by the model API

### 6. Access and Safety Boundaries

Retrieval is limited before any model call:

- Only authenticated users can ask questions.
- Only `ready`, **approved** documents are searched, for every role. A member's
  upload is held until an admin approves it: its owner and admins can see it,
  it goes to the admin's queue (Needs attention) as soon as it has been read, and
  it is never used in answers before approval. Admin uploads are approved on upload.
- **Tenant isolation:** every query is scoped to the user's organisation.
  Another organisation's documents return 404 and are never searched or cited.
- Administrators can access all documents **in their organisation**.
- Regular users can access documents they own and documents approved for
  their organisation.
- Users may optionally restrict a question to selected document IDs.
- Upload, preview, approval, reprocessing, and deletion actions are protected by
  ownership and role checks.

Asal is a document-assistance tool, not an autonomous decision system. Answers
can still be incomplete or incorrect because OCR, lexical retrieval, source
documents, and language models can all introduce errors. Users should inspect
citations and verify high-impact answers against the original document.

## Screenshots

Taken from a local run with the seeded demo accounts and sample documents, without an AI key.
To retake them after a UI change, run `npm run record:screens` in `frontend/`. It starts a
throwaway backend and database, so your own data is never touched. `npm run record:demo`
re-records the Learn lesson videos the same way, and `npm run test:e2e` runs the
end-to-end approval test as a member and as an admin.

**Landing page with a labelled example answer**

![Asal landing page with a headline, sign-in panel and an example answer with two cited passages](screenshots/landing.png)

**Home: greeting, question box, top priority, recent documents, questions and activity**

![Asal home with a time-of-day greeting, the question box, a stats bar, a top-priority card, recent document tiles, recent questions and recent activity](screenshots/ask-home.png)

**Answer with page-level citations (extracted passage, no AI)**

![Asal answer extracted from a circular, with the question highlighted as the headline and the cited passage beside it](screenshots/ask-answer-citations.png)

**Cited passage beside the original PDF**

![Asal source dialog showing the highlighted passage above the original PDF](screenshots/source-preview.png)

**Document library with filters and file cards**

![Asal library with status filters, an Add new button and sample documents shown as file cards](screenshots/documents-library.png)

**History as a table**

![Asal history table with search, date filters, sortable columns, row actions and CSV export](screenshots/history-table.png)

**Team members and plan usage**

![Asal settings with plan usage, a team members table with access chips and dates added, an Add member button and the account card](screenshots/settings-plan-usage.png)

**About page**

![Asal About page with the problem, the approach and the technology chips](screenshots/about.png)

**Get to know: the retrieval pipeline in six steps**

![Asal Get to know page with six numbered pipeline steps](screenshots/get-to-know.png)

**Interactive demo: why meaning beats matching (keyword, semantic and hybrid)**

![Asal interactive demo comparing keyword, semantic and hybrid search on an English question and a Malay passage](screenshots/semantic-demo.png)
