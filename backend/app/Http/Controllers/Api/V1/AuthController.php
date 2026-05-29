<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\LoginRequest;
use App\Http\Requests\Api\V1\RegisterRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::create([
            'name' => trim($data['first_name'].' '.$data['last_name']),
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'country_code' => strtoupper($data['country_code']),
            'ethnicity_slug' => $data['ethnicity_slug'],
            'timezone' => $data['timezone'],
        ]);

        return response()->json([
            'message' => 'Account created successfully.',
            'user' => $this->userPayload($user),
            ...$this->issueToken($user),
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        return response()->json([
            'message' => 'Signed in successfully.',
            'user' => $this->userPayload($user),
            ...$this->issueToken($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $token = $request->user()->currentAccessToken();
        $token?->delete();

        return response()->json(['message' => 'Signed out successfully.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $this->userPayload($request->user()),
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
        ];
    }

    /**
     * @return array{token: string, expires_in: int, expires_at: string}
     */
    private function issueToken(User $user): array
    {
        $user->tokens()->delete();

        $expirationMinutes = max(1, (int) config('sanctum.expiration', 60));
        $expiresAt = now()->addMinutes($expirationMinutes);

        $token = $user->createToken('videomatch-web', ['*'], $expiresAt)->plainTextToken;

        return [
            'token' => $token,
            'expires_in' => $expirationMinutes * 60,
            'expires_at' => $expiresAt->toIso8601String(),
        ];
    }
}
