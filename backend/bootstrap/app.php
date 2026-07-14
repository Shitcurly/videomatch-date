<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withBroadcasting(
        __DIR__.'/../routes/channels.php',
        // InjectTokenFromCookie must run before auth:sanctum so the httpOnly
        // auth cookie is promoted to a bearer token — this route is in neither
        // the web nor api group, so the group-level registration doesn't reach it.
        ['middleware' => [\App\Http\Middleware\InjectTokenFromCookie::class, 'auth:sanctum']],
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->redirectGuestsTo(fn () => null);

        // Behind a reverse proxy (Caddy in the Docker deployment) the app must
        // trust X-Forwarded-* headers, or request()->secure(), signed URLs, and
        // the Secure cookie flag all break. Set TRUSTED_PROXIES=* there.
        if ($proxies = env('TRUSTED_PROXIES')) {
            $middleware->trustProxies(
                at: $proxies === '*' ? '*' : array_map('trim', explode(',', $proxies)),
            );
        }

        $middleware->alias([
            'admin.key' => \App\Http\Middleware\EnsureAdminApiKey::class,
            'admin.access' => \App\Http\Middleware\EnsureAdminAccess::class,
            'admin.user' => \App\Http\Middleware\EnsureAdminUser::class,
            'admin.permission' => \App\Http\Middleware\EnsureAdminPermission::class,
            'verified.email' => \App\Http\Middleware\EnsureEmailVerified::class,
        ]);

        // The auth-token cookies carry a Sanctum bearer token, which is already
        // opaque and unguessable — keep them out of cookie encryption so their
        // value is read identically regardless of route group (api has no
        // EncryptCookies, web does).
        $middleware->encryptCookies(except: [
            \App\Http\Middleware\InjectTokenFromCookie::USER_COOKIE,
            \App\Http\Middleware\InjectTokenFromCookie::ADMIN_COOKIE,
        ]);

        // The api group ships without cookie middleware; add the queue writer so
        // the httpOnly auth cookies we queue on login/logout reach the response.
        // The cookies are except-listed above, so they stay plaintext (an opaque
        // Sanctum token) and need no encrypt/decrypt pass.
        $middleware->appendToGroup('api', \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class);

        // Promote the httpOnly auth cookie to a bearer token before auth runs.
        // (/broadcasting/auth gets it explicitly via withBroadcasting above,
        // since that route belongs to no middleware group.)
        $middleware->prependToGroup('api', \App\Http\Middleware\InjectTokenFromCookie::class);

        $middleware->appendToGroup('api', \App\Http\Middleware\SecurityHeaders::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
