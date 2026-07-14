# Deploying VideoMatch (Docker, Ubuntu 24.04)

The whole stack runs in Docker behind a single [Caddy](https://caddyserver.com)
proxy that terminates TLS automatically. One command brings everything up.

## Architecture

```
                        ┌──────────────────────── VPS ───────────────────────┐
 browser ── 80/443 ──▶  Caddy ──┬─ /api /broadcasting /up ─▶ backend (php-fpm)
                        │       ├─ /storage/*  ─▶ uploads volume (static)
                        │       ├─ /app /apps  ─▶ reverb (websockets)
                        │       └─ everything  ─▶ frontend (Next.js)
                        │
                        │  queue worker ── scheduler ── mysql 8.4
                        └─────────────────────────────────────────────────────┘
```

- **backend / queue / scheduler / reverb** share one image (`CONTAINER_ROLE` picks the job).
- The **fpm** container runs migrations + idempotent seeders (reference data,
  admin account) on every boot; the others wait for it.
- User uploads live in the `storage_data` volume, served directly by Caddy.
- Only Caddy publishes ports. Everything else is on an internal network.

## First deployment

```bash
# on the VPS
git clone <your-repo-url> videomatch && cd videomatch
cp .env.production.example .env
nano .env          # set DEPLOY_DOMAIN=your.domain (or leave empty for IP mode)
./deploy.sh
```

That's it. `deploy.sh` will:

1. Install Docker if it's missing.
2. Generate every secret that's still blank (`APP_KEY`, DB passwords, Reverb
   credentials, admin password, admin API key) — it never overwrites values
   you set yourself.
3. Derive all URLs from `DEPLOY_DOMAIN` (or the server IP when empty).
4. Build the images and start the stack.

With a real domain pointed at the VPS, Caddy provisions Let's Encrypt
certificates automatically — no certbot, no cron.

Verify:

```bash
curl -s https://your.domain/up            # → HTML "ok" page (Laravel health)
curl -s https://your.domain/api/v1/health # → {"status":"ok",...}
./deploy.sh status
```

Admin panel: `https://your.domain/admin` — credentials are `ADMIN_EMAIL` /
`ADMIN_PASSWORD` from `.env`.

## Updating

```bash
./deploy.sh update    # git pull + rebuild + restart (zero data loss)
```

Database, uploads, and TLS certificates live in named volumes
(`mysql_data`, `storage_data`, `caddy_data`) and survive rebuilds.

## Optional integrations

All of these are just `.env` edits followed by `./deploy.sh` (a rebuild is
needed for `NEXT_PUBLIC_*`-derived values: VAPID public key, Google client ID,
Reverb key, URLs):

| Feature | Variables |
| --- | --- |
| Stripe payments | `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` (webhook URL: `https://your.domain/api/v1/stripe/webhook`) |
| Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (authorized origin = your site URL) |
| Web push | run `docker compose -f docker-compose.prod.yml exec backend php artisan webpush:vapid`, paste keys, redeploy |
| Real email | `MAIL_MAILER=smtp` + SMTP credentials, then `REQUIRE_EMAIL_VERIFICATION=true` |
| Daily.co video | `DAILY_API_KEY`, `DAILY_DOMAIN` |
| Giphy | `GIPHY_API_KEY` |

## Operations cheat-sheet

```bash
./deploy.sh logs                  # tail everything
./deploy.sh status                # container health
./deploy.sh down                  # stop (volumes preserved)

# artisan inside the running backend
docker compose -f docker-compose.prod.yml exec backend php artisan tinker
docker compose -f docker-compose.prod.yml exec backend php artisan admin:create you@co.com --role=support

# database backup
docker compose -f docker-compose.prod.yml exec mysql \
  sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" videomatch' > backup.sql
```

## Notes & gotchas

- **`NEXT_PUBLIC_*` values are baked at build time.** Changing the domain,
  Reverb key, VAPID public key, or Google client ID requires
  `./deploy.sh update` (rebuild), not just a restart.
- **IP mode** (`DEPLOY_DOMAIN` empty) serves plain HTTP on port 80. Browsers
  block camera/microphone and service workers on insecure origins, so
  video/push features need a real domain + HTTPS.
- Laravel logs go to stderr → `docker logs`. `LOG_CHANNEL=stderr` is set in
  the env template.
- Upload limits: PHP allows 20 MB (`backend/docker/php.ini`); the app itself
  caps chat attachments at 16 MB and photos at 5 MB.
- The dev `docker-compose.yml` (local MySQL only) is untouched; production
  uses `docker-compose.prod.yml` exclusively.
