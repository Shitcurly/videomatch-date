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
            $allowed = (array) config('videomatch.admin_api_key_permissions', []);

            if (in_array($permission, $allowed, true)) {
                return $next($request);
            }

            return response()->json([
                'message' => "Forbidden. The admin API key is not permitted to perform: {$permission}.",
            ], 403);
        }

        $admin = $request->attributes->get('admin_user');
        if (! $admin || ! $admin->hasPermission($permission)) {
            return response()->json([
                'message' => "Forbidden. Missing permission: {$permission}. Run: php artisan admin:sync-permissions",
            ], 403);
        }

        // Enforce two-factor enrollment before any capability is exercised. The
        // MFA setup/enable routes are not permission-gated, so a fresh admin can
        // still reach them to enroll.
        if (config('videomatch.admin_mfa_required') && ! $admin->totp_enabled) {
            return response()->json([
                'message' => 'Two-factor authentication is required. Set up MFA in security settings to continue.',
                'mfa_enrollment_required' => true,
            ], 403);
        }

        return $next($request);
    }
}
