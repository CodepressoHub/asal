# Hosting the public demo

Demo mode gives visitors a read-only copy of Asal with sample data and a one-click guest sign-in.

## What `DEMO_MODE=true` does

- `POST /api/auth/demo` signs in the seeded guest (`user@asal.test`, role user). It returns 404 when demo mode is off.
- `GET /api/config` returns `{"demo": true}`; the frontend shows a "Try the demo" button and a banner.
- Signup, uploads, reprocess, approvals, deletes, member changes, profile edits and clearing chat history return `403` with `code: demo_read_only`.
- Asking questions still works, rate limited per IP (5 per minute).
- The scheduler runs `php artisan asal:demo-reset` every `DEMO_RESET_HOURS` hours: it re-seeds the sample documents and clears the demo organisation's chat history.
- Seeding is allowed with `APP_ENV=production` while demo mode is on.

## Setup

1. Set `DEMO_MODE=true` and `DEMO_RESET_HOURS=6` in `backend/.env`.
2. `php artisan migrate --force && php artisan db:seed --force` (creates the demo accounts and sample documents).
3. Build the frontend with `VITE_API_URL` pointing at your API (no dev credentials are prefilled in production builds).

## Production checklist

- `APP_ENV=production`, `APP_DEBUG=false`, a fresh `APP_KEY`.
- Strong database password; do not reuse the seeded `password` for any real account (change or remove `admin@asal.test`).
- Set a monthly spending cap on the AI provider key (`OPENAI_API_KEY`), or leave it empty to use the free extractive answers.
- Scheduler cron, every minute: `* * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1`
- CORS: set `FRONTEND_URL` to the exact origin of the deployed frontend.
- Serve over HTTPS.
