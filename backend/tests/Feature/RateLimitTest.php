<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RateLimitTest extends TestCase
{
    use RefreshDatabase;

    public function test_auth_endpoints_are_rate_limited(): void
    {
        $lastStatus = 200;

        for ($i = 0; $i < 12; $i++) {
            $response = $this->postJson('/api/v1/auth/login', [
                'email' => 'nobody@example.com',
                'password' => 'wrong-password',
            ]);
            $lastStatus = $response->status();
        }

        $this->assertSame(429, $lastStatus);
    }
}
