<?php

namespace Tests\Feature;

use App\Mail\LoginCodeMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class OtpLoginTest extends TestCase
{
    use RefreshDatabase;

    private function seedCode(string $email, string $code, int $attempts = 0): void
    {
        Cache::put('login_otp:'.strtolower($email), [
            'hash' => Hash::make($code),
            'attempts' => $attempts,
        ], now()->addMinutes(10));
    }

    public function test_request_sends_code_to_registered_email(): void
    {
        Mail::fake();
        User::factory()->create(['email' => 'otp@videomatch.test']);

        $this->postJson('/api/v1/auth/otp/request', ['email' => 'otp@videomatch.test'])
            ->assertOk();

        Mail::assertSent(LoginCodeMail::class);
        $this->assertNotNull(Cache::get('login_otp:otp@videomatch.test'));
    }

    public function test_request_does_not_send_or_reveal_unknown_email(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/auth/otp/request', ['email' => 'nobody@videomatch.test'])
            ->assertOk();

        Mail::assertNothingSent();
        $this->assertNull(Cache::get('login_otp:nobody@videomatch.test'));
    }

    public function test_valid_code_signs_user_in_and_verifies_email(): void
    {
        $user = User::factory()->unverified()->create(['email' => 'otp2@videomatch.test']);
        $this->seedCode('otp2@videomatch.test', '123456');

        $this->postJson('/api/v1/auth/otp/verify', [
            'email' => 'otp2@videomatch.test',
            'code' => '123456',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonStructure(['token', 'expires_at']);

        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        // Code is single-use.
        $this->assertNull(Cache::get('login_otp:otp2@videomatch.test'));
    }

    public function test_wrong_code_is_rejected_and_counts_against_attempts(): void
    {
        User::factory()->create(['email' => 'otp3@videomatch.test']);
        $this->seedCode('otp3@videomatch.test', '123456');

        $this->postJson('/api/v1/auth/otp/verify', [
            'email' => 'otp3@videomatch.test',
            'code' => '000000',
        ])->assertStatus(422);

        $record = Cache::get('login_otp:otp3@videomatch.test');
        $this->assertSame(1, $record['attempts']);
    }

    public function test_code_is_locked_after_too_many_attempts(): void
    {
        User::factory()->create(['email' => 'otp4@videomatch.test']);
        $this->seedCode('otp4@videomatch.test', '123456', attempts: 5);

        // Even the correct code fails once the attempt cap is hit.
        $this->postJson('/api/v1/auth/otp/verify', [
            'email' => 'otp4@videomatch.test',
            'code' => '123456',
        ])->assertStatus(422);

        $this->assertNull(Cache::get('login_otp:otp4@videomatch.test'));
    }
}
