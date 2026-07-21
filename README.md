# VideoMatch

Premium video-first dating platform — **Next.js** frontend + **Laravel** API.

## Structure

```
vmatch-update/
├── frontend/     # Next.js 15 (App Router, Tailwind 4)
├── backend/      # Laravel 13 API
└── docs/         # Architecture, deployment, payments, roadmap
```

## Quick start

### Backend (API)

**Database:** MySQL 8 (`utf8mb4`). See [`docs/DATABASE.md`](docs/DATABASE.md) for setup.

**Architecture:** Full system diagrams and data flows — [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

```bash
# Optional: start MySQL via Docker
docker compose up -d mysql

# Create DB (if not using Docker auto-create)
# mysql -u root -p -e "CREATE DATABASE videomatch CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

cd backend
php ../path/to/composer.phar install   # or composer install
cp .env.example .env
# Edit .env: DB_HOST, DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan migrate --seed
php artisan serve
# API: http://127.0.0.1:8000
```

**After pulling backend changes**, run `php artisan migrate` again. If schema is out of sync, run `php artisan migrate:fresh --seed` (wipes local data).

### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
# App: http://localhost:3000
```

Set `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000` in `frontend/.env.local`.

### Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth 2.0 Client ID** (Web application).
2. **Authorized JavaScript origins:** `http://localhost:3000` (and your production app URL).
3. Set the client ID in **`backend/.env`** (the login page reads it from the API automatically):
   ```
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```
   Restart `php artisan serve` after changing `.env`.

   Optional: set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `frontend/.env.local` instead (then restart `npm run dev`).

4. Run `php artisan migrate` if you have not since pulling (adds `users.google_id`).

**API:** `POST /api/v1/auth/google` with `{ "credential": "<Google ID token>" }` returns a Sanctum token. New Google users without country/ethnicity/timezone get `needs_onboarding: true` — complete via `PATCH /api/v1/auth/onboarding` (authenticated).

### API endpoints (authenticated)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/profile` | Full profile + completion |
| PATCH | `/api/v1/profile` | Update headline, bio, gender, birth date |
| PATCH | `/api/v1/profile/sections/{section}` | `appearance`, `education`, `personality`, `skills` |
| POST | `/api/v1/profile/avatar` | Upload profile photo (multipart) |
| GET/POST/DELETE | `/api/v1/intro-reel` | Intro reel file or YouTube/Vimeo URL |

### Themed events & bookings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/v1/themed-events` | No | List themed events (`?day=0` filter) |
| GET | `/api/v1/themed-events/{slug}` | No | Themed event + upcoming occurrences |
| POST | `/api/v1/bookings/checkout` | Yes | Start checkout (`occurrence_id`) |
| GET | `/api/v1/bookings` | Yes | User bookings |
| POST | `/api/v1/bookings/confirm` | Yes | Confirm after Stripe (`session_id`) |

**Dev mode:** If `STRIPE_SECRET` is empty, checkout marks bookings paid instantly (no payment).

### Stripe setup

See **[`docs/STRIPE-PAYMENTS.md`](docs/STRIPE-PAYMENTS.md)** for the full payment setup guide (keys, webhooks, testing, production checklist).

Quick start:

1. Add to `backend/.env`:
   ```
   STRIPE_SECRET=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   FRONTEND_URL=http://localhost:3000
   ```
2. Forward webhooks locally:
   ```bash
   stripe listen --forward-to http://127.0.0.1:8000/api/v1/stripe/webhook
   ```
3. Test card: `4242 4242 4242 4242`

**Dev mode:** Leave `STRIPE_SECRET` empty to confirm bookings without payment.

### Admin themed event CRUD

Set `ADMIN_API_KEY` in `.env`, then:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/admin/themed-events \
  -H "X-Admin-Key: your-key" -H "Content-Type: application/json" \
  -d '{"title":"New Themed Event","day_of_week":2,"start_time":"19:00","end_time":"20:00","timezone":"America/New_York","price_cents":2000,"capacity":20}'
```

Regenerate occurrences: `POST /api/v1/admin/themed-events/sync-occurrences`

### Discover, matches & chat

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/discover/today` | Up to 7 curated profiles |
| POST | `/api/v1/discover/{userId}/action` | `curious` or `not_now` (mutual → match) |
| GET | `/api/v1/matches` | Your matches |
| GET | `/api/v1/conversations` | Inbox |
| GET/POST | `/api/v1/conversations/{id}/messages` | Thread |
| GET/POST/DELETE | `/api/v1/conversations/{id}/meet-links` | Server-created private Daily calls (mutual matches only) |
| POST | `/api/v1/conversations/{id}/meet-links/{linkId}/join` | Issue a participant-bound Daily token |
| POST | `/api/v1/conversations/{id}/close` | Graceful closure |
| GET | `/api/v1/themed-event-rooms/{occurrenceId}` | Live themed event lobby (paid booking required) |
| POST | `/api/v1/themed-event-rooms/{occurrenceId}/interest` | Signal interest in attendee |

**Demo users** (password: `password`): `alex.demo@videomatch.test`, `jordan.demo@videomatch.test`, etc. — run `php artisan db:seed --class=DemoUsersSeeder`.

### Real-time chat (Laravel Reverb)

**Terminal 3** — WebSocket server:

```bash
cd backend
php artisan reverb:start
```

Add to `backend/.env` and `frontend/.env.local` (see `.env.example` files):

```
BROADCAST_CONNECTION=reverb
REVERB_APP_KEY=videomatch-local-key
REVERB_APP_SECRET=videomatch-local-secret
REVERB_APP_ID=videomatch-local
```

Messages show **Live** when connected; otherwise they poll every 5 seconds.

### WebRTC video themed events (Daily.co)

1. Create a free account at [daily.co](https://www.daily.co).
2. Add `DAILY_API_KEY=your_key` to `backend/.env`.
3. In a themed event room, click **Join video event** when status is `lobby` or `live`.

Rooms are created automatically per occurrence. Without Daily, set `meeting_url` on an occurrence manually.

## Implementation phases

| Phase | Status | Scope |
|-------|--------|-------|
| M0 | Done | Design system, landing page, reference data API |
| M1 | Done | Auth, registration |
| M2 | Done | Profile tapestry, avatar upload, intro reel |
| M3 | Done | Themed events, occurrences, Stripe checkout, bookings |
| M4 | Done | Discover, matches, chat, live themed event room |
| M5 | Done | Real-time chat (Reverb) + Daily.co WebRTC themed events |
| M3 | Planned | AI matching, chat |

## Media assets

Generate images/videos using prompts in [`docs/MEDIA_PROMPTS.md`](docs/MEDIA_PROMPTS.md), then place files in `frontend/public/media/`.

**Appearance (light / dark / system):** [`docs/THEMING.md`](docs/THEMING.md) — settings at `/settings` when logged in.
