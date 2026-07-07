<?php

namespace App\Support;

use App\Http\Middleware\InjectTokenFromCookie;
use Illuminate\Support\Facades\Cookie;

/**
 * Centralizes issuance of the httpOnly auth-token cookies so their security
 * attributes stay consistent across the user and admin flows.
 */
class AuthCookie
{
    public static function queueUser(string $token, int $minutes): void
    {
        Cookie::queue(self::make(InjectTokenFromCookie::USER_COOKIE, $token, $minutes));
    }

    public static function queueAdmin(string $token, int $minutes): void
    {
        Cookie::queue(self::make(InjectTokenFromCookie::ADMIN_COOKIE, $token, $minutes));
    }

    public static function forgetUser(): void
    {
        Cookie::queue(Cookie::forget(InjectTokenFromCookie::USER_COOKIE));
    }

    public static function forgetAdmin(): void
    {
        Cookie::queue(Cookie::forget(InjectTokenFromCookie::ADMIN_COOKIE));
    }

    private static function make(string $name, string $token, int $minutes): \Symfony\Component\HttpFoundation\Cookie
    {
        return cookie(
            name: $name,
            value: $token,
            minutes: $minutes,
            path: '/',
            domain: null,
            secure: app()->environment('production'),
            httpOnly: true,
            raw: false,
            sameSite: 'lax',
        );
    }
}
