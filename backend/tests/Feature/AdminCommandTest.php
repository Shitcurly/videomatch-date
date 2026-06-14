<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminCommandTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
    }

    public function test_admin_create_command_creates_user_with_role(): void
    {
        $this->artisan('admin:create', [
            'email' => 'ops@example.com',
            '--password' => 'secure-pass-1',
            '--name' => 'Ops Lead',
            '--role' => 'trust_safety',
        ])->assertSuccessful();

        $admin = AdminUser::where('email', 'ops@example.com')->first();
        $this->assertNotNull($admin);
        $this->assertSame('Ops Lead', $admin->name);
        $this->assertTrue($admin->hasPermission('fraud.view'));
        $this->assertFalse($admin->hasPermission('billing.refund'));
    }

    public function test_admin_create_rejects_duplicate_email(): void
    {
        $this->artisan('admin:create', [
            'email' => 'admin@videomatch.test',
            '--password' => 'another-pass',
        ])->assertFailed();
    }

    public function test_admin_reset_password_command_updates_hash(): void
    {
        $admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
        $oldHash = $admin->password;

        $this->artisan('admin:reset-password', [
            'email' => 'admin@videomatch.test',
            '--password' => 'new-admin-pass',
            '--revoke-tokens' => true,
        ])->assertSuccessful();

        $admin->refresh();
        $this->assertNotSame($oldHash, $admin->password);
        $this->assertTrue(Hash::check('new-admin-pass', $admin->password));
        $this->assertSame(0, $admin->tokens()->count());
    }

    public function test_admin_reset_password_fails_for_unknown_email(): void
    {
        $this->artisan('admin:reset-password', [
            'email' => 'missing@example.com',
            '--password' => 'new-admin-pass',
        ])->assertFailed();
    }
}
