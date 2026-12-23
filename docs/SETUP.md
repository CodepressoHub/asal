# Setup and reference

[Back to the README](../README.md)

## Demo Accounts

**Development and demos only.** The seeder does nothing when
`APP_ENV=production`; in production, sign up from the landing page instead.
Run the backend seeders, then sign in with:

- Admin: `admin@asal.test` / `password`
- User: `user@asal.test` / `password`

Both belong to the **Demo Agency** organisation (`team` plan), which also gets
five starter documents from the seeder. Admins can approve uploaded documents
and manage the team. Users can query their own documents and approved
organisation documents. Anyone can also create a new organisation from the
landing page; it starts on the `free` plan.

The seeder is safe to re-run (`php artisan db:seed`); it will not duplicate the
starter documents.

## Local Development

Install Bun 1.3.14 or newer, PHP 8.4.1 or newer, and Composer, with `bun`,
`php`, and `composer` available on your PATH.

Scanned or partially scanned PDFs also require Poppler (`pdftoppm`) and
Tesseract (`tesseract`) on PATH, with the `eng` and `ind` language data installed.
If the server cannot find them on PATH, set `PDFTOPPM_BINARY` and
`TESSERACT_BINARY` in `backend/.env` to their full executable paths. Set
`TESSDATA_PREFIX` to the language-data directory if using a custom location.
Quote paths containing spaces. Restart your terminal and development server,
then use Retry extraction on documents uploaded before OCR was available.

For a fresh checkout, set up the backend once (keep an existing `.env` and
application key if already configured):

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
cd ..
```

Install the frontend dependencies:

```bash
cd frontend
bun install
cd ..
```

Start both servers from the project root:

```bash
bun run dev:all
```

Open the URL printed by Vite (normally `http://localhost:5173`; it selects
the next free port if needed). The API runs at `http://localhost:8000/api`.
Press `Ctrl+C` to stop both servers. You can also start them separately with
`bun run dev:backend` and `bun run dev:frontend`. The backend starts PHP directly
with Laravel's development router so it can be stopped cleanly on Windows.
The local PHP request timeout is five minutes to allow multi-page OCR to finish.
Port 8000 must be free before starting.

If PowerShell blocks the npm-installed `bun.ps1` shim, use
`bun.cmd run dev:all` instead.

Set `frontend/.env` if your API is not on `http://localhost:8000/api`:

```bash
VITE_API_URL=http://localhost:8000/api
```

## Semantic Search Setup (optional)

```bash
ollama pull bge-m3
```

Then in `backend/.env`:

```bash
EMBEDDINGS_ENABLED=true
EMBEDDINGS_BASE_URL=http://localhost:11434/v1
EMBEDDINGS_MODEL=bge-m3
EMBEDDINGS_MIN_SIMILARITY=0.42
```

Run `php artisan migrate`, then upload again or press Retry on existing documents
so they get indexed (the seeder indexes the starter documents when enabled).
It runs fine on CPU: embeddings are computed once per document at upload.

### Hosted instead of local

Set `EMBEDDINGS_BASE_URL`, `EMBEDDINGS_MODEL` and `EMBEDDINGS_API_KEY` for any
OpenAI-compatible `/embeddings` service. Passages and questions are then sent to
that provider, so check its terms first. Changing the model means re-indexing
(press Retry on each document) and re-tuning `EMBEDDINGS_MIN_SIMILARITY`.

## AI Setup

Add these to `backend/.env`:

```bash
OPENAI_API_KEY=your_api_key
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

`gpt-4o-mini` is the repository's default, not a requirement. Set
`OPENAI_MODEL` to another model supported by your configured endpoint if
needed. The selected model must support the chat completions request format
used by `AiAnswerService`.

If `OPENAI_API_KEY` is empty, Asal returns a local retrieval-based answer from
the closest document passage. If the external request fails, the application
also falls back locally instead of failing the complete question workflow.

When running Docker, pass the settings through the host environment before
building or starting the containers:

```powershell
$env:OPENAI_API_KEY="your_api_key"
$env:OPENAI_MODEL="gpt-4o-mini"
docker compose up -d --build
```

Never commit a real API key. Store it in `backend/.env`, your shell environment,
or a production secret manager. Environment files are excluded by `.gitignore`;
the `.env.example` files contain only safe placeholders.

## Docker

Docker is the easiest way to run the complete application. Make sure Docker
Desktop is running, then open PowerShell and go to the project directory:

```powershell
cd path\to\asal
docker compose up -d --build
```

The first build can take several minutes while Docker downloads the PHP, Node,
MySQL, and Composer dependencies. After the containers start, open:

- Frontend: `http://localhost:5173`
- API: `http://localhost:8000/api`

Sign in with the seeded administrator account:

```text
Email: admin@asal.test
Password: password
```

To check that the containers are running:

```powershell
docker compose ps
```

For future starts, the images are already built:

```powershell
docker compose up -d
```

To view application logs:

```powershell
docker compose logs -f
```

Press `Ctrl+C` to stop following the logs. To stop and remove the running
containers:

```powershell
docker compose down
```

If dependencies or Dockerfiles change, rebuild with:

```powershell
docker compose up -d --build
```

## Troubleshooting

- **"Cannot read properties of null (reading 'token')" on sign-in.** On Windows,
  PHP's built-in server can print an HTML `Notice: file_put_contents() ... errno=22`
  before the JSON body. The frontend now ignores that prefix. To remove the
  notice itself, start the server with `php -d display_errors=0`.
- **Tests and your data.** `phpunit.xml` uses an in-memory database so running
  the suite never touches `database.sqlite`.

## API Highlights

- `POST /api/login`
- `POST /api/register` (creates an organisation; body includes `organisation`)
- `GET /api/organisation` (usage against plan limits)
- `GET /api/members`, `POST /api/members` (admin only)
- `POST /api/sample-data` (admin only; adds the five sample documents)
- `GET /api/documents`
- `POST /api/documents`
- `PATCH /api/documents/{document}/approval`
- `POST /api/questions`
- `GET /api/chats`
