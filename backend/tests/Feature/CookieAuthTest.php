<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class CookieAuthTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Issue a JSON request carrying the given cookies. call() reliably places
     * cookies on the request bag (the withUnencryptedCookie helper does not in
     * this framework version), matching how a browser sends them.
     *
     * @param  array<string, string>  $cookies
     */
    private function jsonWithCookies(string $method, string $uri, array $cookies): TestResponse
    {
        return $this->call($method, $uri, [], $cookies, [], [
            'HTTP_ACCEPT' => 'application/json',
        ]);
    }

    public function test_login_issues_httponly_auth_cookie(): void
    {
        User::factory()->create(['email' => 'cookie@videomatch.test']);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'cookie@videomatch.test',
            'password' => 'password',
        ])->assertOk();

        $response->assertCookie('vm_token');

        $cookie = collect($response->headers->getCookies())
            ->firstWhere(fn ($c) => $c->getName() === 'vm_token');

        $this->assertNotNull($cookie);
        $this->assertTrue($cookie->isHttpOnly(), 'Auth cookie must be httpOnly.');
        $this->assertSame('lax', strtolower((string) $cookie->getSameSite()));
    }

    public function test_request_authenticates_from_cookie_without_bearer_header(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('web')->plainTextToken;

        $this->jsonWithCookies('GET', '/api/v1/auth/me', ['vm_token' => $token])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);
    }

    public function test_admin_cookie_authenticates_admin_routes(): void
    {
        $this->seed(\Database\Seeders\AdminSeeder::class);
        $admin = \App\Models\AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
        $token = $admin->createToken('admin-console', ['admin'])->plainTextToken;

        // The admin cookie name is used only for /api/v1/admin/* paths.
        $this->jsonWithCookies('GET', '/api/v1/admin/auth/me', ['vm_admin_token' => $token])
            ->assertOk()
            ->assertJsonPath('admin.email', 'admin@videomatch.test');
    }

    public function test_explicit_bearer_header_still_takes_precedence(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('native')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);
    }

    public function test_logout_clears_the_auth_cookie(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('web')->plainTextToken;

        $this->jsonWithCookies('POST', '/api/v1/auth/logout', ['vm_token' => $token])
            ->assertOk()
            ->assertCookieExpired('vm_token');
    }
}
