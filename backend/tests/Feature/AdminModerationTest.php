<?php

namespace Tests\Feature;

use App\Models\AdminActionLog;
use App\Models\AdminUser;
use App\Models\SafetyReport;
use App\Models\User;
use App\Services\MatchService;
use App\Services\SafetyService;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminModerationTest extends TestCase
{
    use RefreshDatabase;

    private AdminUser $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
        $this->admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
    }

    public function test_admin_can_list_and_update_reports(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);

        $report = app(SafetyService::class)->report(
            $alice,
            $bob->id,
            'harassment',
            'Inappropriate messages',
            $match->conversation->id,
        );

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/moderation/reports?status=open')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.priority', 'P0');

        $this->withToken($token)
            ->patchJson("/api/v1/admin/moderation/reports/{$report->id}", [
                'status' => 'actioned',
                'internal_notes' => 'Warned user',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'actioned');

        $this->assertDatabaseHas('admin_action_logs', [
            'action' => 'report.updated',
            'resource_type' => 'safety_report',
            'resource_id' => $report->id,
        ]);
    }

    public function test_api_key_cannot_read_moderation_reports(): void
    {
        // The static API key is scoped to themed event automation only. It must not be
        // able to read user reports / message transcripts, which require the
        // moderation.view permission granted only to real admin accounts.
        config(['videomatch.admin_api_key' => 'test-admin-key']);

        $alice = User::factory()->create();
        $bob = User::factory()->create();
        app(SafetyService::class)->report($alice, $bob->id, 'spam');

        $this->withHeader('X-Admin-Key', 'test-admin-key')
            ->getJson('/api/v1/admin/moderation/reports')
            ->assertForbidden();
    }

    public function test_admin_can_suspend_user(): void
    {
        $user = User::factory()->create();
        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->patchJson("/api/v1/admin/users/{$user->id}/status", [
                'status' => 'suspended',
                'reason' => 'Policy violation',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'suspended');

        $this->assertDatabaseHas('admin_action_logs', [
            'action' => 'user.status_updated',
            'resource_type' => 'user',
            'resource_id' => $user->id,
        ]);
    }

    public function test_support_role_cannot_suspend_users(): void
    {
        $supportRole = \App\Models\AdminRole::where('slug', 'support')->firstOrFail();
        $support = AdminUser::create([
            'name' => 'Support Agent',
            'email' => 'support@videomatch.test',
            'password' => 'password',
            'is_active' => true,
        ]);
        $support->roles()->sync([$supportRole->id]);

        $user = User::factory()->create();
        $token = $support->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->patchJson("/api/v1/admin/users/{$user->id}/status", [
                'status' => 'banned',
            ])
            ->assertForbidden();
    }
}
