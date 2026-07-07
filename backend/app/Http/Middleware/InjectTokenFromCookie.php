<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Bridges the httpOnly auth cookie into Sanctum's bearer-token flow.
 *
 * The SPA holds its token in an httpOnly cookie (unreadable by JS, so it
 * survives XSS) and talks to the API same-origin, so the browser sends the
 * cookie automatically. When a request arrives with the cookie but no
 * Authorization header, we promote the cookie to a bearer token so the rest of
 * the auth stack (Sanctum + the admin middlewares) works unchanged. Native
 * clients that send a real Authorization header are untouched.
 */
class InjectTokenFromCookie
{
    public const USER_COOKIE = 'vm_token';
    public const ADMIN_COOKIE = 'vm_admin_token';

    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->headers->has('Authorization')) {
            $cookieName = $request->is('api/v1/admin/*')
                ? self::ADMIN_COOKIE
                : self::USER_COOKIE;

            $token = $request->cookie($cookieName);

            if (is_string($token) && $token !== '') {
                $request->headers->set('Authorization', 'Bearer '.$token);
            }
        }

        return $next($request);
    }
}
