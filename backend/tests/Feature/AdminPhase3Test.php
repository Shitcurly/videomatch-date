<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\Booking;
use App\Models\DailyKpiSnapshot;
use App\Models\ModerationCase;
use App\Models\ThemedEvent;
use App\Models\ThemedEventOccurrence;
use App\Models\User;
use App\Models\UserLoginEvent;
use App\Services\CuratedDiscoverService;
use App\Services\DailyKpiRollupService;
use App\Services\SafetyService;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPhase3Test extends TestCase
{
    use RefreshDatabase;

    private AdminUser $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
        $this->admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
    }

    public function test_safety_report_creates_moderation_case(): void
    {
        $reporter = User::factory()->create();
        $reported = User::factory()->create();

        $report = app(SafetyService::class)->report($reporter, $reported->id, 'harassment', 'Details');

        $this->assertNotNull($report->moderation_case_id);
        $case = ModerationCase::find($report->moderation_case_id);
        $this->assertNotNull($case);
        $this->assertSame($reported->id, $case->subject_user_id);
        $this->assertSame('P0', $case->priority);
        $this->assertStringStartsWith('CASE-', $case->case_number);
    }

    public function test_shadowbanned_user_hidden_from_discover(): void
    {
        $viewer = User::factory()->create(['status' => 'active']);
        $viewer->profile()->create(['completion_percent' => 80, 'headline' => 'Hi']);
        $hidden = User::factory()->create(['status' => 'shadowbanned']);
        $hidden->profile()->create(['completion_percent' => 80, 'headline' => 'Hidden']);

        $results = app(CuratedDiscoverService::class)->todayFor($viewer);

        $this->assertFalse($results->contains(fn ($row) => $row['user']->id === $hidden->id));
    }

    public function test_shadowbanned_viewer_sees_empty_discover(): void
    {
        $viewer = User::factory()->create(['status' => 'shadowbanned']);
        $viewer->profile()->create(['completion_percent' => 80]);

        $other = User::factory()->create(['status' => 'active']);
        $other->profile()->create(['completion_percent' => 80]);

        $results = app(CuratedDiscoverService::class)->todayFor($viewer);

        $this->assertTrue($results->isEmpty());
    }

    public function test_admin_can_shadowban_user(): void
    {
        $user = User::factory()->create(['status' => 'active']);
        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->patchJson("/api/v1/admin/users/{$user->id}/status", [
                'status' => 'shadowbanned',
                'reason' => 'Spam behavior',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'shadowbanned');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'status' => 'shadowbanned',
        ]);
    }

    public function test_admin_user_360_includes_sessions_and_logins(): void
    {
        $user = User::factory()->create();
        $user->createToken('iphone', ['*'], now()->addHour());
        UserLoginEvent::create([
            'user_id' => $user->id,
            'device_name' => 'iphone',
            'ip_address' => '127.0.0.1',
            'logged_in_at' => now(),
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/v1/admin/users/{$user->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data.sessions')
            ->assertJsonCount(1, 'data.login_history')
            ->assertJsonStructure([
                'data' => [
                    'verification' => ['avatar_status', 'intro_reel_status'],
                ],
            ]);
    }

    public function test_admin_lists_moderation_cases(): void
    {
        $reporter = User::factory()->create();
        $reported = User::factory()->create();
        app(SafetyService::class)->report($reporter, $reported->id, 'spam');

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/moderation/cases?status=open')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.type', 'safety_report');
    }

    public function test_admin_lists_paid_bookings(): void
    {
        $user = User::factory()->create();
        $themedEvent = ThemedEvent::create([
            'title' => 'Test Themed Event',
            'slug' => 'test-themed-event',
            'description' => 'Test',
            'day_of_week' => 1,
            'start_time' => '19:00:00',
            'end_time' => '21:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 2500,
            'capacity' => 10,
            'is_active' => true,
        ]);
        $occurrence = ThemedEventOccurrence::create([
            'themed_event_id' => $themedEvent->id,
            'starts_at' => now()->addDay(),
            'ends_at' => now()->addDay()->addHours(2),
            'seats_total' => 10,
            'seats_booked' => 0,
            'status' => 'scheduled',
        ]);
        Booking::create([
            'user_id' => $user->id,
            'themed_event_occurrence_id' => $occurrence->id,
            'status' => 'paid',
            'amount_cents' => 2500,
            'currency' => 'usd',
            'paid_at' => now(),
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/billing/payments?status=paid')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.amount_cents', 2500);
    }

    public function test_kpi_rollup_command_persists_snapshot(): void
    {
        User::factory()->create(['created_at' => now()->subDay()]);

        $this->artisan('admin:rollup-kpis', ['date' => now()->subDay()->toDateString()])
            ->assertSuccessful();

        $snapshot = DailyKpiSnapshot::query()
            ->whereDate('snapshot_date', now()->subDay())
            ->first();

        $this->assertNotNull($snapshot);
        $this->assertSame(1, $snapshot->new_users);
    }

    public function test_dashboard_includes_shadowban_count_and_rollup(): void
    {
        User::factory()->create(['status' => 'shadowbanned']);
        app(DailyKpiRollupService::class)->rollupForDate(now()->subDay());

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/dashboard/overview')
            ->assertOk()
            ->assertJsonPath('data.shadowbanned_users', 1)
            ->assertJsonStructure(['data' => ['rollup' => ['yesterday', 'today']]]);
    }
}
