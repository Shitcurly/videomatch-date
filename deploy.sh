#!/usr/bin/env bash
# VideoMatch — one-command production deploy for Ubuntu 24.04.
#
#   ./deploy.sh            build + start (first run generates all secrets)
#   ./deploy.sh update     git pull, rebuild, restart
#   ./deploy.sh logs       tail all logs
#   ./deploy.sh status     service status
#
# Optional: set DEPLOY_DOMAIN in .env first for automatic HTTPS.
set -euo pipefail
cd "$(dirname "$0")"

COMPOSE="docker compose -f docker-compose.prod.yml"

# ── 1. Docker present? Install if not (official convenience script). ────────
if ! command -v docker >/dev/null 2>&1; then
    echo "→ Installing Docker…"
    curl -fsSL https://get.docker.com | sh
fi
if ! docker compose version >/dev/null 2>&1; then
    echo "→ Installing docker compose plugin…"
    apt-get update -qq && apt-get install -y -qq docker-compose-plugin
fi

# ── 2. Ensure .env exists. ────────────────────────────────────────────────────
if [ ! -f .env ]; then
    echo "→ Creating .env from .env.production.example"
    cp .env.production.example .env
fi

# set_if_empty KEY VALUE — fill KEY only when it's still blank (idempotent,
# never overwrites anything you set by hand).
set_if_empty() {
    if grep -qE "^$1=\s*$" .env; then
        # use | as sed delimiter; values never contain |
        sed -i "s|^$1=.*|$1=$2|" .env
        echo "   $1 → generated"
    fi
}

rand_hex() { openssl rand -hex "$1"; }

# ── 3. Generate secrets on first run. ────────────────────────────────────────
echo "→ Filling missing secrets in .env"
set_if_empty APP_KEY "base64:$(openssl rand -base64 32)"
set_if_empty DB_PASSWORD "$(rand_hex 16)"
set_if_empty MYSQL_ROOT_PASSWORD "$(rand_hex 16)"
set_if_empty REVERB_APP_ID "$(rand_hex 8)"
set_if_empty REVERB_APP_KEY "$(rand_hex 16)"
set_if_empty REVERB_APP_SECRET "$(rand_hex 24)"
set_if_empty ADMIN_PASSWORD "$(rand_hex 12)"
set_if_empty ADMIN_API_KEY "$(rand_hex 24)"

# ── 4. Derive URLs from DEPLOY_DOMAIN (or the server IP). ────────────────────
domain="$(grep -E '^DEPLOY_DOMAIN=' .env | cut -d= -f2- | tr -d '[:space:]')"
if [ -n "$domain" ]; then
    origin="https://$domain"
    set_if_empty SITE_ADDRESS "$domain"
    set_if_empty NEXT_PUBLIC_REVERB_HOST "$domain"
    set_if_empty NEXT_PUBLIC_REVERB_PORT "443"
    set_if_empty NEXT_PUBLIC_REVERB_SCHEME "https"
else
    ip="$(hostname -I 2>/dev/null | awk '{print $1}')"
    ip="${ip:-127.0.0.1}"
    origin="http://$ip"
    echo "   DEPLOY_DOMAIN empty — using HTTP on $ip (set a domain later for TLS)"
    set_if_empty SITE_ADDRESS ":80"
    set_if_empty NEXT_PUBLIC_REVERB_HOST "$ip"
    set_if_empty NEXT_PUBLIC_REVERB_PORT "80"
    set_if_empty NEXT_PUBLIC_REVERB_SCHEME "http"
fi
set_if_empty APP_URL "$origin"
set_if_empty FRONTEND_URL "$origin"
set_if_empty NEXT_PUBLIC_API_URL "$origin"
set_if_empty NEXT_PUBLIC_SITE_URL "$origin"

# ── 5. Commands. ──────────────────────────────────────────────────────────────
case "${1:-up}" in
up)
    echo "→ Building and starting the stack (first build takes a few minutes)…"
    $COMPOSE up -d --build
    ;;
update)
    echo "→ Pulling latest code…"
    git pull --ff-only
    echo "→ Rebuilding and restarting…"
    $COMPOSE up -d --build
    ;;
logs)
    exec $COMPOSE logs -f --tail=100
    ;;
status)
    exec $COMPOSE ps
    ;;
down)
    exec $COMPOSE down
    ;;
*)
    echo "Usage: ./deploy.sh [up|update|logs|status|down]" >&2
    exit 1
    ;;
esac

echo
echo "─────────────────────────────────────────────"
$COMPOSE ps
echo
echo "✓ VideoMatch is starting at: $origin"
echo "  Health check:  $origin/up"
echo "  Admin login:   $origin/admin  (credentials in .env: ADMIN_EMAIL / ADMIN_PASSWORD)"
echo
echo "  Logs:    ./deploy.sh logs"
echo "  Update:  ./deploy.sh update"
