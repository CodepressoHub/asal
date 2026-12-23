# Contributing

Thanks for looking at Asal. It is a proof of concept for learning, so small,
clear changes are very welcome. Starter ideas are in
[docs/GOOD-FIRST-ISSUES.md](docs/GOOD-FIRST-ISSUES.md).

## Setup

Easiest: Docker Desktop, then `docker compose up -d --build` and open
http://localhost:5173. For running without Docker, see [docs/SETUP.md](docs/SETUP.md).

Backend (PHP 8.2 or newer, Composer):

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
```

Frontend (Node 22):

```bash
cd frontend
npm ci
npm run dev
```

## Checks before a PR

```bash
cd backend && php artisan test     # PHPUnit
cd frontend && npm run lint        # ESLint
cd frontend && npm run build       # production build
```

CI runs the same checks. Please add or update a test when you change backend
behaviour, especially anything touching organisation scoping (see
`backend/tests/Feature/TenancyTest.php`).

## Pull request flow

1. Open an issue first for anything big, or pick a good first issue.
2. Fork, then branch from `main` (`fix/short-name` or `feat/short-name`).
3. Keep the change focused; one topic per PR.
4. Fill in the PR template, and mention how you tested.
5. Be patient: this is maintained in spare time.

Do not include real documents, API keys or personal data in issues or PRs.
Security problems: see [SECURITY.md](SECURITY.md).

By contributing you agree your work is released under the [MIT license](LICENSE).
Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
