<?php

namespace App\Services;

use App\Models\SupportTicket;

class SupportTicketService
{
    public function createForUser(int $userId, string $subject, string $body, string $category = 'general'): SupportTicket
    {
        $year = now()->format('Y');
        $count = SupportTicket::query()->whereYear('created_at', $year)->count() + 1;

        return SupportTicket::create([
            'ticket_number' => sprintf('TICKET-%s-%06d', $year, $count),
            'user_id' => $userId,
            'subject' => $subject,
            'body' => $body,
            'category' => $category,
            'status' => 'open',
            'priority' => $this->priorityForCategory($category),
        ]);
    }

    private function priorityForCategory(string $category): string
    {
        return match ($category) {
            'billing', 'safety' => 'P1',
            'account' => 'P2',
            default => 'P3',
        };
    }
}
