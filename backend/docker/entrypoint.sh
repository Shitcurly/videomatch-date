#!/bin/sh
# VideoMatch backend entrypoint. One image, four roles:
#   CONTAINER_ROLE=fpm       php-fpm API server (runs migrations first)
#   CONTAINER_ROLE=queue     queue worker
#   CONTAINER_ROLE=scheduler cron-style scheduler
#   CONTAINER_ROLE=reverb    websocket server
set -e
cd /var/www

role="${CONTAINER_ROLE:-fpm}"

echo "[entrypoint] role=$role — waiting for database…"
i=0
until php -r '
    $tries = new PDO(
        sprintf("mysql:host=%s;port=%s;dbname=%s",
            getenv("DB_HOST") ?: "mysql",
            getenv("DB_PORT") ?: "3306",
            getenv("DB_DATABASE") ?: "videomatch"),
        getenv("DB_USERNAME"), getenv("DB_PASSWORD"),
        [PDO::ATTR_TIMEOUT => 3]
    );' >/dev/null 2>&1; do
    i=$((i + 1))
    if [ "$i" -ge 60 ]; then
        echo "[entrypoint] database not reachable after 60 attempts — giving up" >&2
        exit 1
    fi
    sleep 2
done
echo "[entrypoint] database is up"

# The storage volume may be freshly created — make sure the tree exists.
mkdir -p storage/app/public \
    storage/framework/cache/data storage/framework/sessions \
    storage/framework/views storage/logs

if [ "$role" = "fpm" ]; then
    php artisan storage:link 2>/dev/null || true
    echo "[entrypoint] running migrations…"
    php artisan migrate --force
    # Idempotent baseline data: countries/ethnicities/timezones + admin account
    # (from ADMIN_EMAIL / ADMIN_PASSWORD). Demo seeders are deliberately not run.
    php artisan db:seed --class=ReferenceDataSeeder --force
    php artisan db:seed --class=AdminSeeder --force
else
    # Sidecar roles wait for the fpm container to finish migrating so they
    # never run against a half-migrated schema.
    echo "[entrypoint] waiting for migrations…"
    i=0
    until php artisan migrate:status >/dev/null 2>&1; do
        i=$((i + 1))
        if [ "$i" -ge 60 ]; then
            echo "[entrypoint] migrations never completed — giving up" >&2
            exit 1
        fi
        sleep 2
    done
fi

# Cache what we can. route:cache is best-effort: closure routes (e.g. the
# /health endpoint) cannot be serialized, and that's fine.
php artisan config:cache
php artisan event:cache
php artisan view:cache 2>/dev/null || true
php artisan route:cache 2>/dev/null || echo "[entrypoint] route:cache skipped (closure routes)"

case "$role" in
fpm)
    exec php-fpm --nodaemonize
    ;;
queue)
    exec php artisan queue:work --tries=3 --backoff=5 --max-time=3600 --memory=192
    ;;
scheduler)
    exec php artisan schedule:work
    ;;
reverb)
    exec php artisan reverb:start --host=0.0.0.0 --port=8080
    ;;
*)
    echo "[entrypoint] unknown CONTAINER_ROLE '$role'" >&2
    exit 1
    ;;
esac
