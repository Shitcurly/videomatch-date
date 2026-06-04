<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class GoogleAuthService
{
    /**
     * Verify a Google Identity Services ID token and return its claims.
     *
     * @return array{sub: string, email: string, email_verified: bool, given_name?: string, family_name?: string, name?: string}
     */
    public function verifyIdToken(string $idToken): array
    {
        $response = Http::timeout(10)->get('https://oauth2.googleapis.com/tokeninfo', [
            'id_token' => $idToken,
        ]);

        if (! $response->ok()) {
            throw new RuntimeException('Invalid Google sign-in token.');
        }

        /** @var array<string, mixed> $payload */
        $payload = $response->json();

        $clientId = config('services.google.client_id');
        if (! $clientId || ($payload['aud'] ?? null) !== $clientId) {
            throw new RuntimeException('Google token audience mismatch.');
        }

        if (! in_array($payload['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)) {
            throw new RuntimeException('Google token issuer mismatch.');
        }

        if (empty($payload['email']) || empty($payload['sub'])) {
            throw new RuntimeException('Google token is missing required user information.');
        }

        if (($payload['email_verified'] ?? 'false') !== 'true' && $payload['email_verified'] !== true) {
            throw new RuntimeException('Google account email is not verified.');
        }

        return [
            'sub' => (string) $payload['sub'],
            'email' => (string) $payload['email'],
            'email_verified' => true,
            'given_name' => isset($payload['given_name']) ? (string) $payload['given_name'] : null,
            'family_name' => isset($payload['family_name']) ? (string) $payload['family_name'] : null,
            'name' => isset($payload['name']) ? (string) $payload['name'] : null,
        ];
    }
}
