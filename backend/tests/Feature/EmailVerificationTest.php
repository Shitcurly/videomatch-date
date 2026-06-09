<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_sends_a_verification_notification(): void
    {
        Notification::fake();

        \DB::table('countries')->insert([
            'code' => 'US', 'name' => 'United States', 'is_active' => true,
        ]);
        \DB::table('ethnicities')->insert([
            'slug' => 'other', 'name' => 'Other', 'is_active' => true,
        ]);
        \DB::table('timezones')->insert([
            'iana' => 'UTC', 'label' => 'UTC', 'offset' => '+00:00', 'is_active' => true,
        ]);

        $this->postJson('/api/v1/auth/register', [
            'first_name' => 'Vera',
            'last_name' => 'Ify',
            'email' => 'vera@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'country_code' => 'US',
            'ethnicity_slug' => 'other',
            'timezone' => 'UTC',
        ])->assertCreated()
            ->assertJsonPath('user.email_verified', false);

        Notification::assertSentTo(
            User::where('email', 'vera@example.com')->first(),
            VerifyEmail::class,
        );
    }

    public function test_signed_verification_link_verifies_the_email(): void
    {
        $user = User::factory()->unverified()->create();

        $url = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())],
        );

        $this->get($url)->assertRedirect();

        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_gate_blocks_unverified_users_when_enabled(): void
    {
        Config::set('videomatch.require_email_verification', true);

        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/profile')
            ->assertStatus(409)
            ->assertJsonPath('email_verification_required', true);
    }

    public function test_gate_is_noop_when_disabled(): void
    {
        Config::set('videomatch.require_email_verification', false);

        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/profile')->assertOk();
    }
}
