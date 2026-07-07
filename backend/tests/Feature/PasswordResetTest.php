<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_sends_reset_notification(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'reset@videomatch.test']);

        $this->postJson('/api/v1/auth/password/forgot', [
            'email' => 'reset@videomatch.test',
        ])->assertOk();

        Notification::assertSentTo($user, ResetPassword::class);
    }

    public function test_forgot_does_not_reveal_unknown_email(): void
    {
        Notification::fake();

        $this->postJson('/api/v1/auth/password/forgot', [
            'email' => 'nobody@videomatch.test',
        ])->assertOk();

        Notification::assertNothingSent();
    }

    public function test_reset_updates_password_and_revokes_tokens(): void
    {
        $user = User::factory()->create([
            'email' => 'reset2@videomatch.test',
            'uses_random_password' => true,
        ]);
        $staleToken = $user->createToken('old-device')->plainTextToken;
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/auth/password/reset', [
            'token' => $token,
            'email' => 'reset2@videomatch.test',
            'password' => 'new-secure-pass',
            'password_confirmation' => 'new-secure-pass',
        ])->assertOk();

        $user->refresh();
        $this->assertTrue(Hash::check('new-secure-pass', $user->password));
        $this->assertFalse((bool) $user->uses_random_password);
        $this->assertCount(0, $user->tokens);

        // The stale token no longer authenticates.
        $this->withToken($staleToken)
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized();
    }

    public function test_reset_rejects_invalid_token(): void
    {
        User::factory()->create(['email' => 'reset3@videomatch.test']);

        $this->postJson('/api/v1/auth/password/reset', [
            'token' => 'not-a-real-token',
            'email' => 'reset3@videomatch.test',
            'password' => 'new-secure-pass',
            'password_confirmation' => 'new-secure-pass',
        ])->assertStatus(422);
    }
}
