# syntax=docker/dockerfile:1

# ---- Stage 1: PHP dependencies -------------------------------------------
FROM composer:2 AS vendor
WORKDIR /app

COPY composer.json composer.lock ./
RUN composer install \
    --no-dev --no-scripts --no-autoloader \
    --prefer-dist --no-interaction --no-progress

COPY . .
RUN composer dump-autoload --optimize --no-dev --classmap-authoritative

# ---- Stage 2: runtime ------------------------------------------------------
FROM php:8.3-fpm-alpine AS app

# System libs + PHP extensions Laravel/Reverb/webpush/Stripe need.
RUN apk add --no-cache icu-libs libzip gmp oniguruma \
    && apk add --no-cache --virtual .build-deps \
        icu-dev libzip-dev gmp-dev oniguruma-dev linux-headers $PHPIZE_DEPS \
    && docker-php-ext-install -j"$(nproc)" \
        pdo_mysql mbstring bcmath gmp intl zip pcntl opcache sockets \
    && apk del .build-deps

COPY docker/php.ini /usr/local/etc/php/conf.d/zz-videomatch.ini
COPY docker/php-fpm.conf /usr/local/etc/php-fpm.d/zz-videomatch.conf

WORKDIR /var/www

COPY --from=vendor --chown=www-data:www-data /app /var/www
COPY --chown=www-data:www-data docker/entrypoint.sh /usr/local/bin/entrypoint.sh

RUN sed -i 's/\r$//' /usr/local/bin/entrypoint.sh \
    && chmod +x /usr/local/bin/entrypoint.sh \
    && mkdir -p storage/app/public storage/framework/cache/data \
        storage/framework/sessions storage/framework/views storage/logs \
        bootstrap/cache \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data storage bootstrap/cache

USER www-data

# fpm (default) | queue | scheduler | reverb — set via CONTAINER_ROLE
ENV CONTAINER_ROLE=fpm

EXPOSE 9000 8080

ENTRYPOINT ["entrypoint.sh"]
