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
