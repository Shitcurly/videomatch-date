<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MultiDeviceAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_logging_in_on_second_device_keeps_first_device_token_valid(): void
    {
        $user = User::factory()->create([
            'email' => 'multi@example.com',
            'password' => Hash::make('secret-password'),
            'uses_random_password' => false,
        ]);

        $firstLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'multi@example.com',
            'password' => 'secret-password',
            'device_name' => 'iPhone',
        ])->assertOk();

        $firstToken = $firstLogin->json('token');

        $this->postJson('/api/v1/auth/login', [
            'email' => 'multi@example.com',
            'password' => 'secret-password',
            'device_name' => 'MacBook',
        ])->assertOk();

        // The first device's token must still authenticate.
        $this->withHeader('Authorization', "Bearer {$firstToken}")
            ->getJson('/api/v1/profile')
            ->assertOk();

        $this->assertSame(2, $user->fresh()->tokens()->count());
    }

    public function test_same_device_relogin_replaces_its_own_token(): void
    {
        $user = User::factory()->create([
            'email' => 'same@example.com',
            'password' => Hash::make('secret-password'),
            'uses_random_password' => false,
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'same@example.com',
            'password' => 'secret-password',
            'device_name' => 'iPhone',
        ])->assertOk();

        $this->postJson('/api/v1/auth/login', [
            'email' => 'same@example.com',
            'password' => 'secret-password',
            'device_name' => 'iPhone',
        ])->assertOk();

        $this->assertSame(1, $user->fresh()->tokens()->count());
    }
}
