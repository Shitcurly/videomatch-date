<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BroadcastAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_private_channel_authorizes_from_auth_cookie(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('web')->plainTextToken;

        // No Authorization header — only the httpOnly cookie carries the token,
        // exactly as the SPA sends it to the proxied /broadcasting/auth. A 200
        // means Sanctum authenticated the user (via the cookie) AND the
        // user.{id} channel callback authorized them; the pre-fix behavior was
        // 401 because the cookie was never promoted to a bearer token here.
        $this->call('POST', '/broadcasting/auth', [
            'socket_id' => '123.456',
            'channel_name' => 'private-user.'.$user->id,
        ], ['vm_token' => $token], [], ['HTTP_ACCEPT' => 'application/json'])
            ->assertOk();
    }

    public function test_private_channel_auth_rejects_unauthenticated_request(): void
    {
        $this->call('POST', '/broadcasting/auth', [
            'socket_id' => '123.456',
            'channel_name' => 'private-user.1',
        ], [], [], ['HTTP_ACCEPT' => 'application/json'])
            ->assertUnauthorized();
    }

    public function test_broadcasting_auth_includes_cors_headers_for_frontend_origin(): void
    {
        $this->withHeaders([
            'Origin' => 'http://localhost:3000',
            'Access-Control-Request-Method' => 'POST',
            'Access-Control-Request-Headers' => 'authorization,content-type',
        ])
            ->options('/broadcasting/auth')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');
    }
}
