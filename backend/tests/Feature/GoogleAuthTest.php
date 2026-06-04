<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_google_config_reports_when_client_id_is_set(): void
    {
        config(['services.google.client_id' => 'test-client-id.apps.googleusercontent.com']);

        $this->getJson('/api/v1/auth/google/config')
            ->assertOk()
            ->assertJson([
                'client_id' => 'test-client-id.apps.googleusercontent.com',
                'configured' => true,
            ]);
    }

    public function test_google_config_reports_unconfigured_when_client_id_missing(): void
    {
        config(['services.google.client_id' => null]);

        $this->getJson('/api/v1/auth/google/config')
            ->assertOk()
            ->assertJson([
                'client_id' => null,
                'configured' => false,
            ]);
    }

    public function test_google_sign_in_creates_user_and_returns_token(): void
    {
        config(['services.google.client_id' => 'test-client-id.apps.googleusercontent.com']);

        Http::fake([
            'oauth2.googleapis.com/tokeninfo*' => Http::response([
                'sub' => 'google-user-123',
                'email' => 'newuser@example.com',
                'email_verified' => 'true',
                'given_name' => 'New',
                'family_name' => 'User',
                'name' => 'New User',
                'aud' => 'test-client-id.apps.googleusercontent.com',
                'iss' => 'https://accounts.google.com',
            ]),
        ]);

        $response = $this->postJson('/api/v1/auth/google', [
            'credential' => 'fake-id-token',
        ]);

        $response->assertCreated()
            ->assertJsonPath('needs_onboarding', true)
            ->assertJsonStructure(['token', 'user' => ['id', 'email']]);

        $this->assertDatabaseHas('users', [
            'email' => 'newuser@example.com',
            'google_id' => 'google-user-123',
        ]);
    }

    public function test_google_sign_in_links_existing_email_account(): void
    {
        config(['services.google.client_id' => 'test-client-id.apps.googleusercontent.com']);

        $user = User::factory()->create([
            'email' => 'existing@example.com',
            'google_id' => null,
            'uses_random_password' => false,
        ]);

        Http::fake([
            'oauth2.googleapis.com/tokeninfo*' => Http::response([
                'sub' => 'google-linked-456',
                'email' => 'existing@example.com',
                'email_verified' => 'true',
                'aud' => 'test-client-id.apps.googleusercontent.com',
                'iss' => 'accounts.google.com',
            ]),
        ]);

        $response = $this->postJson('/api/v1/auth/google', [
            'credential' => 'fake-id-token',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.id', $user->id);

        $this->assertSame('google-linked-456', $user->fresh()->google_id);
        $this->assertFalse($user->fresh()->uses_random_password);
    }

    public function test_email_login_works_after_linking_google_to_existing_account(): void
    {
        $user = User::factory()->create([
            'email' => 'existing@example.com',
            'password' => 'password',
            'google_id' => 'google-linked-456',
            'uses_random_password' => true,
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'existing@example.com',
            'password' => 'password',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);

        $this->assertFalse($user->fresh()->uses_random_password);
    }

    public function test_google_only_user_can_set_password_and_login_with_email(): void
    {
        config(['services.google.client_id' => 'test-client-id.apps.googleusercontent.com']);

        Http::fake([
            'oauth2.googleapis.com/tokeninfo*' => Http::response([
                'sub' => 'google-user-789',
                'email' => 'googleonly@example.com',
                'email_verified' => 'true',
                'aud' => 'test-client-id.apps.googleusercontent.com',
                'iss' => 'https://accounts.google.com',
            ]),
        ]);

        $this->postJson('/api/v1/auth/google', [
            'credential' => 'fake-id-token',
        ])->assertCreated();

        $user = User::where('email', 'googleonly@example.com')->firstOrFail();
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/v1/auth/password', [
                'password' => 'new-password-123',
                'password_confirmation' => 'new-password-123',
            ])
            ->assertOk();

        $this->postJson('/api/v1/auth/login', [
            'email' => 'googleonly@example.com',
            'password' => 'new-password-123',
        ])
            ->assertOk()
            ->assertJsonPath('user.email', 'googleonly@example.com');
    }
}
