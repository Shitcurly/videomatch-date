<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\DataAccessLog;
use App\Models\ModerationCase;
use App\Models\User;
use App\Services\MatchService;
use App\Services\SafetyService;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPhase4Test extends TestCase
{
    use RefreshDatabase;

    private AdminUser $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
        $this->admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
    }

    public function test_message_transcript_view_is_logged(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversation = $match->conversation;

        $conversation->messages()->create([
            'user_id' => $alice->id,
            'body' => 'Test message',
            'type' => 'text',
        ]);

        $report = app(SafetyService::class)->report(
            $alice,
            $bob->id,
            'harassment',
            'Details',
            $conversation->id,
        );

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/v1/admin/moderation/reports/{$report->id}/messages")
            ->assertOk();

        $this->assertDatabaseHas('data_access_logs', [
            'access_type' => 'message_transcript.view',
            'resource_type' => 'safety_report',
            'resource_id' => $report->id,
            'subject_user_id' => $bob->id,
        ]);
    }

    public function test_user_detail_includes_risk_profile(): void
    {
        $reported = User::factory()->create(['status' => 'suspended']);
        $reporter = User::factory()->create();
        app(SafetyService::class)->report($reporter, $reported->id, 'spam');

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/v1/admin/users/{$reported->id}")
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'risk' => ['score', 'band', 'signals'],
                ],
            ])
            ->assertJsonPath('data.risk.band', 'medium');
    }

    public function test_dashboard_includes_sla_breaches_and_activity(): void
    {
        $reported = User::factory()->create();
        $reporter = User::factory()->create();
        app(SafetyService::class)->report($reporter, $reported->id, 'harassment');

        $case = ModerationCase::first();
        $case->update([
            'sla_due_at' => now()->subHour(),
            'status' => 'open',
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/dashboard/overview')
            ->assertOk()
            ->assertJsonPath('data.sla_breaches', 1)
            ->assertJsonStructure(['data' => ['recent_activity']]);
    }

    public function test_admin_can_escalate_case(): void
    {
        $reported = User::factory()->create();
        $reporter = User::factory()->create();
        app(SafetyService::class)->report($reporter, $reported->id, 'scam');

        $case = ModerationCase::firstOrFail();
        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson("/api/v1/admin/moderation/cases/{$case->id}/escalate")
            ->assertOk()
            ->assertJsonPath('data.status', 'escalated');

        $this->assertDatabaseHas('moderation_cases', [
            'id' => $case->id,
            'status' => 'escalated',
        ]);
    }

    public function test_report_payload_includes_sla_fields(): void
    {
        $reported = User::factory()->create();
        $reporter = User::factory()->create();
        $report = app(SafetyService::class)->report($reporter, $reported->id, 'harassment');

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/v1/admin/moderation/reports/{$report->id}")
            ->assertOk()
            ->assertJsonStructure([
                'data' => ['sla_due_at', 'sla_breached', 'case_number'],
            ]);
    }
}
