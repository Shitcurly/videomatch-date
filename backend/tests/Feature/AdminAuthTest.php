<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\SafetyReport;
use App\Models\User;
use App\Services\MatchService;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
    }

    public function test_admin_can_login_and_access_dashboard(): void
    {
        $response = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@videomatch.test',
            'password' => 'admin-password',
        ]);

        $response->assertOk()
            ->assertJsonPath('admin.email', 'admin@videomatch.test')
            ->assertJsonStructure(['token', 'admin' => ['permissions', 'roles']]);

        $token = $response->json('token');

        $this->withToken($token)
            ->getJson('/api/v1/admin/dashboard/overview')
            ->assertOk()
            ->assertJsonStructure(['data' => ['open_reports', 'new_users_today']]);
    }

    public function test_admin_without_mfa_is_blocked_from_capabilities_but_can_enroll(): void
    {
        config(['videomatch.admin_mfa_required' => true]);

        $admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
        $this->assertFalse((bool) $admin->totp_enabled);

        $login = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@videomatch.test',
            'password' => 'admin-password',
        ])->assertOk()->assertJsonPath('mfa_enrollment_required', true);

        $token = $login->json('token');

        // Permission-gated actions are blocked until MFA is enrolled...
        $this->withToken($token)
            ->getJson('/api/v1/admin/dashboard/overview')
            ->assertForbidden()
            ->assertJsonPath('mfa_enrollment_required', true);

        // ...but the MFA setup endpoint stays reachable so they can enroll.
        $this->withToken($token)
            ->getJson('/api/v1/admin/auth/mfa/setup')
            ->assertOk()
            ->assertJsonStructure(['secret', 'provisioning_uri']);
    }

    public function test_consumer_token_cannot_access_admin_routes(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/v1/admin/dashboard/overview')
            ->assertUnauthorized();
    }

    public function test_admin_logout_revokes_token(): void
    {
        $admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
        $token = $admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/v1/admin/auth/logout')
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/v1/admin/auth/me')
            ->assertUnauthorized();
    }
}
