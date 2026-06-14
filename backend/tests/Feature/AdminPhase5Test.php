<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\UserLoginEvent;
use App\Services\HeuristicContentModerationService;
use App\Services\MatchService;
use App\Services\SupportTicketService;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPhase5Test extends TestCase
{
    use RefreshDatabase;

    private AdminUser $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
        $this->admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
    }

    public function test_user_can_submit_support_ticket(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/v1/support/tickets', [
                'subject' => 'Billing issue',
                'body' => 'I was charged twice.',
                'category' => 'billing',
            ])
            ->assertCreated()
            ->assertJsonStructure(['data' => ['ticket_number', 'status']]);

        $this->assertDatabaseHas('support_tickets', [
            'user_id' => $user->id,
            'category' => 'billing',
            'status' => 'open',
        ]);
    }

    public function test_scam_message_creates_ai_moderation_flag(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);

        $message = $match->conversation->messages()->create([
            'user_id' => $alice->id,
            'body' => 'Send bitcoin guaranteed returns telegram me at http://scam.test',
            'type' => 'text',
        ]);

        $flag = app(HeuristicContentModerationService::class)->scanMessage($message);

        $this->assertNotNull($flag);
        $this->assertSame('scam', $flag->flag_type);
        $this->assertGreaterThanOrEqual(50, $flag->score);
    }

    public function test_fraud_graph_detects_shared_ip(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        foreach ([$userA, $userB] as $user) {
            UserLoginEvent::create([
                'user_id' => $user->id,
                'ip_address' => '203.0.113.50',
                'logged_in_at' => now(),
            ]);
        }

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/fraud/clusters')
            ->assertOk()
            ->assertJsonPath('data.0.user_count', 2);

        $this->withToken($token)
            ->getJson("/api/v1/admin/users/{$userA->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data.fraud_links');
    }

    public function test_admin_support_ticket_workflow(): void
    {
        $user = User::factory()->create();
        $ticket = app(SupportTicketService::class)->createForUser(
            $user->id,
            'Help',
            'Need assistance',
        );

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/support/tickets?status=open')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->withToken($token)
            ->postJson("/api/v1/admin/support/tickets/{$ticket->id}/reply", [
                'body' => 'We are looking into this.',
            ])
            ->assertOk();

        $this->assertDatabaseHas('support_ticket_replies', [
            'support_ticket_id' => $ticket->id,
        ]);
    }

    public function test_admin_can_decide_ai_flag(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);

        $message = $match->conversation->messages()->create([
            'user_id' => $alice->id,
            'body' => 'Invest now http://a.com http://b.com guaranteed returns telegram me at',
            'type' => 'text',
        ]);

        $flag = app(HeuristicContentModerationService::class)->scanMessage($message);
        $this->assertNotNull($flag);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson("/api/v1/admin/moderation/ai-flags/{$flag->id}/decide", [
                'decision' => 'dismissed',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'dismissed');
    }

    public function test_admin_reply_notifies_user(): void
    {
        $user = User::factory()->create();
        $ticket = app(SupportTicketService::class)->createForUser(
            $user->id,
            'Help',
            'Need assistance',
        );

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson("/api/v1/admin/support/tickets/{$ticket->id}/reply", [
                'body' => 'We are looking into this.',
            ])
            ->assertOk();

        $this->assertDatabaseHas('notifications', [
            'notifiable_id' => $user->id,
            'notifiable_type' => User::class,
        ]);
    }

    public function test_user_can_list_and_view_own_support_tickets(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $mine = app(SupportTicketService::class)->createForUser($user->id, 'Mine', 'Body');
        $theirs = app(SupportTicketService::class)->createForUser($other->id, 'Theirs', 'Body');

        $this->actingAs($user)
            ->getJson('/api/v1/support/tickets')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.ticket_number', $mine->ticket_number);

        $this->actingAs($user)
            ->getJson("/api/v1/support/tickets/{$mine->id}")
            ->assertOk()
            ->assertJsonPath('data.subject', 'Mine');

        $this->actingAs($user)
            ->getJson("/api/v1/support/tickets/{$theirs->id}")
            ->assertNotFound();
    }

    public function test_actioned_ai_flag_shadowbans_user(): void
    {
        $alice = User::factory()->create(['status' => 'active']);
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);

        $message = $match->conversation->messages()->create([
            'user_id' => $alice->id,
            'body' => 'Invest now http://a.com http://b.com guaranteed returns telegram me at',
            'type' => 'text',
        ]);

        $flag = app(HeuristicContentModerationService::class)->scanMessage($message);
        $this->assertNotNull($flag);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson("/api/v1/admin/moderation/ai-flags/{$flag->id}/decide", [
                'decision' => 'actioned',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'actioned')
            ->assertJsonPath('data.user.status', 'shadowbanned');

        $this->assertDatabaseHas('users', [
            'id' => $alice->id,
            'status' => 'shadowbanned',
        ]);
    }

    public function test_dashboard_includes_phase5_metrics(): void
    {
        SupportTicket::create([
            'ticket_number' => 'TICKET-2026-000001',
            'user_id' => User::factory()->create()->id,
            'subject' => 'Test',
            'body' => 'Body',
            'status' => 'open',
            'priority' => 'P3',
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/dashboard/overview')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'open_support_tickets',
                    'open_ai_flags',
                    'fraud_ip_clusters',
                ],
            ])
            ->assertJsonPath('data.open_support_tickets', 1);
    }
}
