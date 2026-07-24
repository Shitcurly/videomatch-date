<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\GoogleAuthRequest;
use App\Http\Requests\Api\V1\LoginRequest;
use App\Http\Requests\Api\V1\OnboardingRequest;
use App\Http\Requests\Api\V1\RegisterRequest;
use App\Http\Requests\Api\V1\SetPasswordRequest;
use App\Mail\LoginCodeMail;
use App\Models\User;
use App\Services\GoogleAuthService;
use App\Services\UserLoginTracker;
use App\Support\AuthCookie;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class AuthController extends Controller
{
    public function __construct(private UserLoginTracker $loginTracker) {}
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::create([
            'name' => trim($data['first_name'].' '.$data['last_name']),
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'uses_random_password' => false,
            'country_code' => strtoupper($data['country_code']),
            'ethnicity_slug' => $data['ethnicity_slug'],
            'timezone' => $data['timezone'],
        ]);

        $user->sendEmailVerificationNotification();

        return response()->json([
            'message' => 'Account created successfully.',
            'user' => $this->userPayload($user),
            ...$this->issueToken($user, $request),
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        if (! $user->hasPasswordLogin()) {
            if (Hash::check($request->validated('password'), $user->password)) {
                $user->forceFill(['uses_random_password' => false])->save();
            } else {
                throw ValidationException::withMessages([
                    'email' => ['This account does not have a password yet. Sign in with Google, or add a password in Settings.'],
                ]);
            }
        } elseif (! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        $this->ensureUserCanSignIn($user);

        return response()->json([
            'message' => 'Signed in successfully.',
            'user' => $this->userPayload($user),
            ...$this->issueToken($user, $request),
        ]);
    }

    /**
     * Send a one-time sign-in code to a registered email. Always responds
     * generically so the endpoint cannot enumerate accounts.
     */
    public function requestOtp(Request $request): JsonResponse
    {
        $email = strtolower(trim($request->validate([
            'email' => ['required', 'email'],
        ])['email']));

        $user = User::where('email', $email)->first();

        if ($user && ($user->status ?? 'active') !== 'banned') {
            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

            Cache::put($this->otpCacheKey($email), [
                'hash' => Hash::make($code),
                'attempts' => 0,
            ], now()->addMinutes(10));

            try {
                Mail::to($email)->send(new LoginCodeMail($code));
            } catch (\Throwable) {
                // Non-blocking; dev uses the log mailer.
            }
        }

        return response()->json([
            'message' => 'If that email is registered, a sign-in code is on its way.',
        ]);
    }

    /**
     * Exchange a valid one-time code for a session. Receiving the code proves
     * control of the inbox, so it also verifies the email.
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'string'],
        ]);

        $email = strtolower(trim($data['email']));
        $code = preg_replace('/\s+/', '', $data['code']) ?? '';
        $key = $this->otpCacheKey($email);
        $record = Cache::get($key);

        $invalid = fn () => ValidationException::withMessages([
            'code' => ['That code is invalid or has expired. Request a new one.'],
        ]);

        // Cap attempts so the 6-digit space can't be brute-forced within the TTL.
        if (! is_array($record) || (int) ($record['attempts'] ?? 0) >= 5) {
            Cache::forget($key);
            throw $invalid();
        }

        if (! preg_match('/^\d{6}$/', $code) || ! Hash::check($code, (string) ($record['hash'] ?? ''))) {
            $record['attempts'] = (int) ($record['attempts'] ?? 0) + 1;
            Cache::put($key, $record, now()->addMinutes(10));
            throw $invalid();
        }

        Cache::forget($key);

        $user = User::where('email', $email)->first();
        if (! $user) {
            throw $invalid();
        }

        $this->ensureUserCanSignIn($user);

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        return response()->json([
            'message' => 'Signed in successfully.',
            'user' => $this->userPayload($user),
            'needs_onboarding' => $this->userNeedsOnboarding($user),
            ...$this->issueToken($user, $request),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $token = $request->user()->currentAccessToken();
        $token?->delete();

        AuthCookie::forgetUser();

        return response()->json(['message' => 'Signed out successfully.']);
    }

    public function logoutAll(Request $request): JsonResponse
    {
        $request->user()->tokens()->delete();

        AuthCookie::forgetUser();

        return response()->json(['message' => 'Signed out of all devices.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $this->userPayload($request->user()),
        ]);
    }

    public function googleConfig(): JsonResponse
    {
        $clientId = config('services.google.client_id');

        return response()->json([
            'client_id' => $clientId ? (string) $clientId : null,
            'configured' => filled($clientId),
        ]);
    }

    public function google(GoogleAuthRequest $request, GoogleAuthService $googleAuth): JsonResponse
    {
        if (! config('services.google.client_id')) {
            return response()->json([
                'message' => 'Google sign-in is not configured.',
            ], 503);
        }

        try {
            $googleUser = $googleAuth->verifyIdToken($request->validated('credential'));
        } catch (RuntimeException $e) {
            throw ValidationException::withMessages([
                'credential' => [$e->getMessage()],
            ]);
        }

        $user = User::where('google_id', $googleUser['sub'])->first()
            ?? User::where('email', $googleUser['email'])->first();

        $firstName = $googleUser['given_name'] ?? null;
        $lastName = $googleUser['family_name'] ?? null;
        $displayName = $googleUser['name'] ?? trim(($firstName ?? '').' '.($lastName ?? ''));

        if ($user) {
            // Link the Google identity and treat the email as verified. We do
            // NOT touch uses_random_password here — linking an OAuth identity
            // must not change whether the account has an email/password login.
            $user->fill([
                'google_id' => $googleUser['sub'],
                'email_verified_at' => $user->email_verified_at ?? now(),
            ]);

            if (! $user->first_name && $firstName) {
                $user->first_name = $firstName;
            }
            if (! $user->last_name && $lastName) {
                $user->last_name = $lastName;
            }
            if (! $user->name && $displayName) {
                $user->name = $displayName;
            }

            $user->save();
        } else {
            $user = User::create([
                'google_id' => $googleUser['sub'],
                'email' => $googleUser['email'],
                'email_verified_at' => now(),
                'name' => $displayName ?: $googleUser['email'],
                'first_name' => $firstName,
                'last_name' => $lastName,
                'password' => Str::password(64),
                'uses_random_password' => true,
            ]);
        }

        $isNewUser = $user->wasRecentlyCreated;

        return response()->json([
            'message' => $isNewUser ? 'Account created with Google.' : 'Signed in with Google.',
            'user' => $this->userPayload($user),
            'needs_onboarding' => $this->userNeedsOnboarding($user),
            ...$this->issueToken($user, $request),
        ], $isNewUser ? 201 : 200);
    }

    public function completeOnboarding(OnboardingRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $user->update([
            'country_code' => strtoupper($data['country_code']),
            'ethnicity_slug' => $data['ethnicity_slug'],
            'timezone' => $data['timezone'],
            'state' => $data['state'] ?? null,
            'city' => $data['city'] ?? null,
            'postal_code' => $data['postal_code'] ?? null,
        ]);

        if (! empty($data['password'])) {
            $user->update([
                'password' => $data['password'],
                'uses_random_password' => false,
            ]);
        }

        return response()->json([
            'message' => 'Profile details saved.',
            'user' => $this->userPayload($user->fresh()),
            'needs_onboarding' => false,
        ]);
    }

    public function setPassword(SetPasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasPasswordLogin()) {
            throw ValidationException::withMessages([
                'password' => ['You already have a password. Use password reset to change it.'],
            ]);
        }

        $user->update([
            'password' => $request->validated('password'),
            'uses_random_password' => false,
        ]);

        return response()->json([
            'message' => 'Password saved. You can now sign in with email and password.',
            'user' => $this->userPayload($user->fresh()),
        ]);
    }

    private function userPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'email' => $user->email,
            'country_code' => $user->country_code,
            'ethnicity_slug' => $user->ethnicity_slug,
            'timezone' => $user->timezone,
            'state' => $user->state,
            'city' => $user->city,
            'postal_code' => $user->postal_code,
            'has_google' => (bool) $user->google_id,
            'has_password_login' => $user->hasPasswordLogin(),
            'email_verified' => $user->hasVerifiedEmail(),
            'membership_tier' => $user->membership_tier ?? 'guest',
            'membership_tier_label' => $user->membershipTierLabel(),
            'avatar_url' => $user->profile?->avatar_path
                ? url(Storage::disk('public')->url($user->profile->avatar_path))
                : null,
        ];
    }

    private function ensureUserCanSignIn(User $user): void
    {
        if (($user->status ?? 'active') === 'banned') {
            throw ValidationException::withMessages([
                'email' => ['This account has been permanently suspended.'],
            ]);
        }

        if (($user->status ?? 'active') === 'suspended') {
            if ($user->suspended_until === null || $user->suspended_until->isFuture()) {
                throw ValidationException::withMessages([
                    'email' => ['This account is temporarily suspended.'],
                ]);
            }
        }
    }

    private function userNeedsOnboarding(User $user): bool
    {
        return ! $user->country_code || ! $user->ethnicity_slug || ! $user->timezone;
    }

    private function otpCacheKey(string $email): string
    {
        return 'login_otp:'.strtolower(trim($email));
    }

    /**
     * Issue a per-device Sanctum token.
     *
     * Unlike a global token reset, this keeps other devices signed in: it only
     * prunes expired tokens and any prior token for the same device, then mints
     * a fresh one. Supports multi-device sessions.
     *
     * @return array{token: string, expires_in: int, expires_at: string}
     */
    private function issueToken(User $user, ?Request $request = null): array
    {
        $deviceName = $this->resolveDeviceName($request);

        // Prune expired tokens (housekeeping) and any existing token for this
        // same device so we don't accumulate stale rows per device.
        $user->tokens()
            ->where(function ($query) use ($deviceName): void {
                $query->whereNotNull('expires_at')
                    ->where('expires_at', '<', now())
                    ->orWhere('name', $deviceName);
            })
            ->delete();

        $expirationMinutes = max(1, (int) config('sanctum.expiration', 60));
        $expiresAt = now()->addMinutes($expirationMinutes);

        $token = $user->createToken($deviceName, ['*'], $expiresAt)->plainTextToken;

        // Deliver the token in an httpOnly cookie (unreadable by JS) as well as
        // the JSON body, so the SPA never has to persist it in localStorage.
        AuthCookie::queueUser($token, $expirationMinutes);

        $this->loginTracker->record($user, $request);

        return [
            'token' => $token,
            'expires_in' => $expirationMinutes * 60,
            'expires_at' => $expiresAt->toIso8601String(),
        ];
    }

    private function resolveDeviceName(?Request $request): string
    {
        $request ??= request();

        $explicit = $request->input('device_name');
        if (is_string($explicit) && trim($explicit) !== '') {
            return Str::limit(trim($explicit), 80, '');
        }

        $userAgent = (string) $request->userAgent();

        return $userAgent !== ''
            ? Str::limit($userAgent, 80, '')
            : 'videomatch-web';
    }
}
