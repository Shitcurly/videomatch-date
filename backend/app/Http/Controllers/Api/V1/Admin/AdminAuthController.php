<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Services\TotpService;
use App\Support\AuthCookie;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    public function __construct(private TotpService $totp) {}

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $admin = AdminUser::where('email', $data['email'])->first();

        if (! $admin || ! $admin->is_active || ! Hash::check($data['password'], $admin->password)) {
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        if ($admin->totp_enabled && $admin->totp_secret) {
            $challenge = Str::random(40);
            Cache::put($this->mfaCacheKey($challenge), $admin->id, now()->addMinutes(5));

            return response()->json([
                'message' => 'MFA required.',
                'mfa_required' => true,
                'mfa_token' => $challenge,
            ]);
        }

        return $this->issueLoginResponse($admin);
    }

    public function verifyMfa(Request $request): JsonResponse
    {
        $data = $request->validate([
            'mfa_token' => ['required', 'string'],
            'code' => ['required', 'string'],
        ]);

        $adminId = Cache::pull($this->mfaCacheKey($data['mfa_token']));
        if (! $adminId) {
            throw ValidationException::withMessages([
                'code' => ['MFA session expired. Sign in again.'],
            ]);
        }

        $admin = AdminUser::find($adminId);
        if (! $admin || ! $admin->is_active || ! $admin->totp_enabled || ! $admin->totp_secret) {
            throw ValidationException::withMessages([
                'code' => ['MFA session invalid. Sign in again.'],
            ]);
        }

        if (! $this->totp->verify($admin->totp_secret, $data['code'])) {
            throw ValidationException::withMessages([
                'code' => ['Invalid authentication code.'],
            ]);
        }

        return $this->issueLoginResponse($admin);
    }

    public function mfaSetup(Request $request): JsonResponse
    {
        $admin = $this->adminFromRequest($request);
        $secret = $this->totp->generateSecret();

        Cache::put($this->mfaSetupCacheKey($admin->id), $secret, now()->addMinutes(10));

        return response()->json([
            'secret' => $secret,
            'provisioning_uri' => $this->totp->provisioningUri($admin->email, $secret),
            'totp_enabled' => $admin->totp_enabled,
        ]);
    }

    public function enableMfa(Request $request): JsonResponse
    {
        $admin = $this->adminFromRequest($request);
        $data = $request->validate([
            'code' => ['required', 'string'],
        ]);

        $secret = Cache::pull($this->mfaSetupCacheKey($admin->id));
        if (! $secret) {
            throw ValidationException::withMessages([
                'code' => ['MFA setup expired. Start again from security settings.'],
            ]);
        }

        if (! $this->totp->verifyPlain($secret, $data['code'])) {
            Cache::put($this->mfaSetupCacheKey($admin->id), $secret, now()->addMinutes(10));
            throw ValidationException::withMessages([
                'code' => ['Invalid authentication code.'],
            ]);
        }

        $admin->update([
            'totp_secret' => $this->totp->encryptSecret($secret),
            'totp_enabled' => true,
        ]);

        return response()->json(['message' => 'Two-factor authentication enabled.']);
    }

    public function disableMfa(Request $request): JsonResponse
    {
        $admin = $this->adminFromRequest($request);
        $data = $request->validate([
            'code' => ['required', 'string'],
        ]);

        if (! $admin->totp_enabled || ! $admin->totp_secret) {
            return response()->json(['message' => 'MFA is not enabled.']);
        }

        if (! $this->totp->verify($admin->totp_secret, $data['code'])) {
            throw ValidationException::withMessages([
                'code' => ['Invalid authentication code.'],
            ]);
        }

        $admin->update([
            'totp_secret' => null,
            'totp_enabled' => false,
        ]);

        return response()->json(['message' => 'Two-factor authentication disabled.']);
    }

    public function logout(Request $request): JsonResponse
    {
        $admin = $request->attributes->get('admin_user');
        if ($admin instanceof AdminUser) {
            $admin->currentAccessToken()?->delete();
        }

        AuthCookie::forgetAdmin();

        return response()->json(['message' => 'Signed out successfully.']);
    }

    public function me(Request $request): JsonResponse
    {
        $admin = $this->adminFromRequest($request);

        return response()->json(['admin' => $this->adminPayload($admin)]);
    }

    private function issueLoginResponse(AdminUser $admin): JsonResponse
    {
        $admin->forceFill(['last_login_at' => now()])->save();

        $ttlMinutes = 8 * 60;
        $token = $admin->createToken(
            'admin-console',
            ['admin'],
            now()->addMinutes($ttlMinutes),
        )->plainTextToken;

        AuthCookie::queueAdmin($token, $ttlMinutes);

        return response()->json([
            'message' => 'Signed in successfully.',
            'mfa_required' => false,
            'mfa_enrollment_required' => (bool) config('videomatch.admin_mfa_required') && ! $admin->totp_enabled,
            'token' => $token,
            'admin' => $this->adminPayload($admin),
        ]);
    }

    private function adminFromRequest(Request $request): AdminUser
    {
        $admin = $request->attributes->get('admin_user');
        if (! $admin instanceof AdminUser) {
            abort(401, 'Unauthorized.');
        }

        return $admin;
    }

    private function adminPayload(AdminUser $admin): array
    {
        return [
            'id' => $admin->id,
            'name' => $admin->name,
            'email' => $admin->email,
            'roles' => $admin->roleSlugs(),
            'permissions' => $admin->permissionSlugs(),
            'totp_enabled' => (bool) $admin->totp_enabled,
        ];
    }

    private function mfaCacheKey(string $token): string
    {
        return 'admin_mfa:'.$token;
    }

    private function mfaSetupCacheKey(int $adminId): string
    {
        return 'admin_mfa_setup:'.$adminId;
    }
}
