# VideoMatch

Premium video-first dating platform — **Next.js** frontend + **Laravel** API.

## Structure

```
vmatch-update/
├── frontend/     # Next.js 15 (App Router, Tailwind 4)
├── backend/      # Laravel 13 API
└── docs/         # Media generation prompts, roadmap
```

## Quick start

### Backend (API)

```bash
cd backend
php ../path/to/composer.phar install   # or composer install
cp .env.example .env
php artisan migrate --seed
php artisan serve
# API: http://127.0.0.1:8000
```

**After pulling backend changes**, run `php artisan migrate` again. If you see `no such table` errors but `migrate` reports nothing pending, your SQLite file is out of sync with the migration history — run `php artisan migrate:fresh --seed` (wipes local data) or apply any new repair migrations in `database/migrations/`.

### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
# App: http://localhost:3000
```

Set `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000` in `frontend/.env.local`.

### API endpoints (authenticated)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/profile` | Full profile + completion |
| PATCH | `/api/v1/profile` | Update headline, bio, gender, birth date |
| PATCH | `/api/v1/profile/sections/{section}` | `appearance`, `education`, `personality`, `skills` |
| POST | `/api/v1/profile/avatar` | Upload profile photo (multipart) |
| GET/POST/DELETE | `/api/v1/intro-reel` | Intro reel file or YouTube/Vimeo URL |

### Salons & bookings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/v1/salons` | No | List salons (`?day=0` filter) |
| GET | `/api/v1/salons/{slug}` | No | Salon + upcoming occurrences |
| POST | `/api/v1/bookings/checkout` | Yes | Start checkout (`occurrence_id`) |
| GET | `/api/v1/bookings` | Yes | User bookings |
| POST | `/api/v1/bookings/confirm` | Yes | Confirm after Stripe (`session_id`) |

**Dev mode:** If `STRIPE_SECRET` is empty, checkout marks bookings paid instantly (no payment).

### Stripe setup

1. Create products/prices in [Stripe Dashboard](https://dashboard.stripe.com) (optional — we use dynamic `price_data`).
2. Add to `backend/.env`:
   ```
   STRIPE_SECRET=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   FRONTEND_URL=http://localhost:3000
   ```
3. Forward webhooks locally:
   ```bash
   stripe listen --forward-to http://127.0.0.1:8000/api/v1/stripe/webhook
   ```

### Admin salon CRUD

Set `ADMIN_API_KEY` in `.env`, then:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/admin/salons \
  -H "X-Admin-Key: your-key" -H "Content-Type: application/json" \
  -d '{"title":"New Salon","day_of_week":2,"start_time":"19:00","end_time":"20:00","timezone":"America/New_York","price_cents":2000,"capacity":20}'
```

Regenerate occurrences: `POST /api/v1/admin/salons/sync-occurrences`

### Discover, matches & chat

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/discover/today` | Up to 7 curated profiles |
| POST | `/api/v1/discover/{userId}/action` | `curious` or `not_now` (mutual → match) |
| GET | `/api/v1/matches` | Your matches |
| GET | `/api/v1/conversations` | Inbox |
| GET/POST | `/api/v1/conversations/{id}/messages` | Thread |
| POST | `/api/v1/conversations/{id}/close` | Graceful closure |
| GET | `/api/v1/salon-rooms/{occurrenceId}` | Live salon lobby (paid booking required) |
| POST | `/api/v1/salon-rooms/{occurrenceId}/interest` | Signal interest in attendee |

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

### WebRTC video salons (Daily.co)

1. Create a free account at [daily.co](https://www.daily.co).
2. Add `DAILY_API_KEY=your_key` to `backend/.env`.
3. In a salon room, click **Join video salon** when status is `lobby` or `live`.

Rooms are created automatically per occurrence. Without Daily, set `meeting_url` on an occurrence manually.

## Implementation phases

| Phase | Status | Scope |
|-------|--------|-------|
| M0 | Done | Design system, landing page, reference data API |
| M1 | Done | Auth, registration |
| M2 | Done | Profile tapestry, avatar upload, intro reel |
| M3 | Done | Salons, occurrences, Stripe checkout, bookings |
| M4 | Done | Discover, matches, chat, live salon room |
| M5 | Done | Real-time chat (Reverb) + Daily.co WebRTC salons |
| M3 | Planned | AI matching, chat |

## Media assets

Generate images/videos using prompts in [`docs/MEDIA_PROMPTS.md`](docs/MEDIA_PROMPTS.md), then place files in `frontend/public/media/`.

**Appearance (light / dark / system):** [`docs/THEMING.md`](docs/THEMING.md) — settings at `/settings` when logged in.
