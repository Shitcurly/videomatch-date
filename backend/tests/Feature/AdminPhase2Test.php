<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\User;
use App\Services\MatchService;
use App\Services\SafetyService;
use App\Services\TotpService;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPhase2Test extends TestCase
{
    use RefreshDatabase;

    private AdminUser $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
        $this->admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
    }

    public function test_admin_mfa_login_flow(): void
    {
        $totp = app(TotpService::class);
        $secret = $totp->generateSecret();
        $this->admin->update([
            'totp_secret' => $totp->encryptSecret($secret),
            'totp_enabled' => true,
        ]);

        $login = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@videomatch.test',
            'password' => 'admin-password',
        ]);

        $login->assertOk()->assertJsonPath('mfa_required', true);
        $mfaToken = $login->json('mfa_token');
        $code = $totp->currentCode($secret);

        $this->postJson('/api/v1/admin/auth/mfa', [
            'mfa_token' => $mfaToken,
            'code' => $code,
        ])
            ->assertOk()
            ->assertJsonStructure(['token', 'admin']);
    }

    public function test_report_messages_endpoint_returns_transcript(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversation = $match->conversation;

        $conversation->messages()->create([
            'user_id' => $alice->id,
            'body' => 'Hello there',
            'type' => 'text',
        ]);

        $report = app(SafetyService::class)->report(
            $alice,
            $bob->id,
            'harassment',
            'Bad messages',
            $conversation->id,
        );

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/v1/admin/moderation/reports/{$report->id}/messages")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.body', 'Hello there');
    }

    public function test_suspended_user_can_submit_guest_appeal(): void
    {
        $user = User::factory()->create([
            'email' => 'banned@test.com',
            'password' => 'password',
            'status' => 'banned',
        ]);

        $this->postJson('/api/v1/appeals/submit', [
            'email' => 'banned@test.com',
            'password' => 'password',
            'reason' => 'I believe this suspension was a mistake because I did not violate guidelines.',
        ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'open');
    }

    public function test_admin_can_resolve_appeal(): void
    {
        $user = User::factory()->create(['status' => 'banned']);
        $appeal = $user->appeals()->create([
            'reason' => 'Please review my account suspension decision carefully.',
            'status' => 'open',
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->patchJson("/api/v1/admin/appeals/{$appeal->id}/resolve", [
                'decision' => 'approved',
                'admin_notes' => 'Restored after review',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');

        $this->assertSame('active', $user->fresh()->status);
    }
}
