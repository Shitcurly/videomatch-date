<?php

namespace Tests\Feature;

use Tests\TestCase;

class BroadcastAuthTest extends TestCase
{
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
