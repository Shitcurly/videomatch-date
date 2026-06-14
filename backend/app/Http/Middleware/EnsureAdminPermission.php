<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminPermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        if ($request->attributes->get('admin_api_key')) {
            return $next($request);
        }

        $admin = $request->attributes->get('admin_user');
        if (! $admin || ! $admin->hasPermission($permission)) {
            return response()->json([
                'message' => "Forbidden. Missing permission: {$permission}. Run: php artisan admin:sync-permissions",
            ], 403);
        }

        return $next($request);
    }
}
