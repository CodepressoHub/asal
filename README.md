# Asal

**Ask your documents a question, then check the passage the answer came from.**

A portfolio project (MVP / proof of concept) showing retrieval-augmented
generation (RAG) with semantic search, built with Laravel, React and Docker.
Works with Malay and English documents, in a bilingual interface.

## See it in action

![Short screen recording: sign in, ask a question, read the cited answer and open the source](docs/demo.gif?v=20261223e)

About 30 seconds: sign in, ask a question, read the answer and check the passage it came from.
Longer lesson videos for each part of the app are in [frontend/public/learn](frontend/public/learn).

## Key features

<table>
  <tr>
    <td width="50%" valign="top">
      <b>A public front page</b><br>
      <img src="docs/screenshots/landing.png?v=20261223e" alt="Landing page with headline, sign-in panel, stats and an example answer" width="100%"><br>
      A clear first impression, in English and Malay, with About and Get to know pages.
    </td>
    <td width="50%" valign="top">
      <b>Answers you can check</b><br>
      <img src="docs/screenshots/ask-answer.png?v=20261223e" alt="Answer with the cited passage highlighted beside it" width="100%"><br>
      Every answer comes from your documents and names the page it used.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>Open the original page</b><br>
      <img src="docs/screenshots/source-preview.png?v=20261223e" alt="Source dialog with the highlighted passage above the original PDF" width="100%"><br>
      One click shows the cited passage above the original PDF.
    </td>
    <td width="50%" valign="top">
      <b>Semantic and keyword search</b><br>
      <img src="docs/screenshots/semantic-demo.png?v=20261223e" alt="Interactive demo comparing keyword, semantic and hybrid search" width="100%"><br>
      An English question can find a Malay passage when an embedding service is on.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>A library with approvals</b><br>
      <img src="docs/screenshots/documents-library.png?v=20261223e" alt="Document library with a pending upload and an Approve button" width="100%"><br>
      Members' uploads wait for an admin to approve them before anyone can ask about them.
    </td>
    <td width="50%" valign="top">
      <b>A home that starts the work</b><br>
      <img src="docs/screenshots/ask-home.png?v=20261223e" alt="Home with greeting, question box, top priority and recent activity" width="100%"><br>
      Ask, see what needs your attention and pick up where you left off.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>History you can search</b><br>
      <img src="docs/screenshots/history-table.png?v=20261223e" alt="History table with search, date filters and CSV export" width="100%"><br>
      Re-ask, review or export past questions and their sources.
    </td>
    <td width="50%" valign="top">
      <b>Teams and plan limits</b><br>
      <img src="docs/screenshots/settings-plan-usage.png?v=20261223e" alt="Settings with plan usage and a members table" width="100%"><br>
      Each organisation is isolated, with roles and usage against its plan.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>About the project</b><br>
      <img src="docs/screenshots/about.png?v=20261223e" alt="About page with the problem, the approach and the technology chips" width="100%"><br>
      What Asal is for, what it does and what it does not do.
    </td>
    <td width="50%" valign="top">
      <b>Learn how it works</b><br>
      <img src="docs/screenshots/get-to-know.png?v=20261223e" alt="Get to know page explaining RAG, with an interactive search demo" width="100%"><br>
      Plain-language pages on RAG, search and citations, in English and Malay.
    </td>
  </tr>
</table>

All screenshots are in [docs/screenshots](docs/screenshots).

## Highlights

| Technology | How Asal uses it |
| --- | --- |
| **RAG** | Retrieves the best passages first, then asks the model to answer only from them. |
| **Semantic search** | Opt-in meaning-based matching through any OpenAI-compatible embedding service. |
| **Vector embeddings** | `bge-m3` by default; cosine similarity computed in PHP (no vector database yet). |
| **Hybrid retrieval** | Keyword score plus vector similarity, with a keyword-only fallback. |
| **Citations** | Page-level sources, with the passage shown beside the original PDF. |
| **Multi-tenancy** | Isolated organisations, roles, approvals and plan limits, covered by tests. |

```text
Upload -> Extract (OCR if scanned) -> Chunk -> Embed (optional)
       -> Retrieve top 6 -> Generate (or quote) -> Cite the page
```

## Retrieval benchmark

24 questions over the five fictional sample documents (`php artisan asal:benchmark`).

| Measure | Keyword only |
| --- | --- |
| Right document ranked first (20 answerable questions) | 11 / 20 |
| Malay, same wording as the document | 5 / 5 |
| Malay, reworded | 4 / 6 |
| Short queries | 2 / 2 |
| English questions about Malay documents | 0 / 7 |
| Unrelated questions correctly returning nothing | 4 / 4 |

Hybrid results are not published yet: they need an embedding service to be run.
The set is small and written by the project itself, so read it as a baseline,
not as a measure of real-world accuracy.

## Why this exists / who it's for

Asal is a small, readable example of a complete RAG app, built to show how the
pieces fit rather than to be a framework. It may help you if you are:

- **learning RAG**: follow [Build a RAG app yourself](docs/BUILD-RAG-YOURSELF.md),
  which maps each stage to real files
- **looking for a starter**: Laravel API, React app, tenancy, roles and tests are
  already wired together
- **comparing retrieval changes**: use the [benchmark](docs/EVALUATION.md)

It is a proof of concept, not production software. A live demo is planned; there
is no hosted version yet.

## Quick start

Needs Docker Desktop, with ports 3306, 8000 and 5173 free.

```bash
docker compose up -d --build
```

Open http://localhost:5173 and sign in with `admin@asal.test` / `password`
(local demo account). No AI key is needed: answers quote the best passage.

To run without Docker, or to switch on semantic search and AI-written answers,
see [Setup](docs/SETUP.md).

## Documentation

- [How it works](docs/HOW-IT-WORKS.md): pipeline, retrieval, citations and more screenshots
- [Setup and reference](docs/SETUP.md): local development, AI settings, Docker, API
- [Build a RAG app yourself](docs/BUILD-RAG-YOURSELF.md): guided tour of the code, stage by stage
- [Evaluation](docs/EVALUATION.md): how the benchmark works and its limits
- [Roadmap](docs/ROADMAP.md): what is not built yet
- [Good first issues](docs/GOOD-FIRST-ISSUES.md): starter tasks for contributors

The signed-out app also has **About** and **Get to know** pages.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md)
and the [Code of Conduct](CODE_OF_CONDUCT.md). To report a vulnerability, see
[SECURITY.md](SECURITY.md).

## Stack

Laravel 12 and Sanctum, React 19, Vite and Tailwind CSS 4, MySQL or SQLite,
Poppler and Tesseract OCR, Docker Compose, PHPUnit.

## Security

This is a proof of concept. It has had a self-review, not a professional audit.

**In place**

- Every document query is scoped to the user's organisation (covered by tests).
- Passwords are hashed; API tokens expire after 7 days (`SANCTUM_EXPIRATION`).
- Rate limits on sign-in, signup, questions, uploads and certificate lookup.
- CORS allows only `FRONTEND_URL` (plus any localhost port when `APP_ENV=local`).
- Uploads are limited to PDF, DOCX and TXT up to 10 MB and stored privately.
- No demo accounts or documents are seeded when `APP_ENV=production`.

**Known limitations before any real deployment**

- `docker-compose.yml` is for local development: debug mode on, simple database
  passwords, and PHP's development server. Do not expose it to the internet.
- Signup is open and e-mail addresses are not verified.
- No password reset, two-factor authentication or audit log.
- The browser keeps the API token in `localStorage`.
- Document text goes into the model prompt, so a malicious document could try to
  steer an answer (prompt injection). Approval and visible citations reduce, but
  do not remove, that risk.
- Extraction and OCR run inside the upload request, without malware scanning.

## Disclaimer

Asal is an independent project, not affiliated with any government body or
company. The sample circulars and press releases come from a fictional agency
written for this demo.

## License

[MIT](LICENSE) © 2026 CodepressoHub
