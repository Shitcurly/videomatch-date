<?php

namespace App\Http\Middleware;

use App\Models\AdminUser;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminUser
{
    public function handle(Request $request, Closure $next, ?string $permission = null): Response
    {
        $admin = $this->resolveAdminUser($request);

        if (! $admin || ! $admin->is_active) {
            return response()->json(['message' => 'Unauthorized.'], 401);
        }

        if ($permission && ! $admin->hasPermission($permission)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $request->attributes->set('admin_user', $admin);
        $request->attributes->set('admin_authenticated', true);

        return $next($request);
    }

    private function resolveAdminUser(Request $request): ?AdminUser
    {
        $token = $request->bearerToken();
        if (! $token) {
            return null;
        }

        $accessToken = PersonalAccessToken::findToken($token);
        if (! $accessToken) {
            return null;
        }

        $tokenable = $accessToken->tokenable;
        if (! $tokenable instanceof AdminUser) {
            return null;
        }

        if ($accessToken->expires_at && $accessToken->expires_at->isPast()) {
            return null;
        }

        $tokenable->withAccessToken($accessToken);

        return $tokenable;
    }
}
