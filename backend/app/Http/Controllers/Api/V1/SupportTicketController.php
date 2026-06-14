<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Services\SupportTicketService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupportTicketController extends Controller
{
    public function __construct(private SupportTicketService $tickets) {}

    public function index(Request $request): JsonResponse
    {
        $tickets = SupportTicket::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->limit(50)
            ->get()
            ->map(fn (SupportTicket $ticket) => $this->payload($ticket));

        return response()->json(['data' => $tickets]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $ticket = SupportTicket::query()
            ->where('user_id', $request->user()->id)
            ->with([
                'replies' => fn ($q) => $q
                    ->where('is_internal', false)
                    ->with('admin:id,name')
                    ->orderBy('id'),
            ])
            ->findOrFail($id);

        return response()->json(['data' => $this->payload($ticket, detailed: true)]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:200'],
            'body' => ['required', 'string', 'max:5000'],
            'category' => ['nullable', 'string', 'max:40'],
        ]);

        $ticket = $this->tickets->createForUser(
            $request->user()->id,
            $data['subject'],
            $data['body'],
            $data['category'] ?? 'general',
        );

        return response()->json([
            'message' => 'Support ticket submitted.',
            'data' => [
                'id' => $ticket->id,
                'ticket_number' => $ticket->ticket_number,
                'status' => $ticket->status,
            ],
        ], 201);
    }

    private function payload(SupportTicket $ticket, bool $detailed = false): array
    {
        $data = [
            'id' => $ticket->id,
            'ticket_number' => $ticket->ticket_number,
            'subject' => $ticket->subject,
            'body' => $ticket->body,
            'category' => $ticket->category,
            'status' => $ticket->status,
            'priority' => $ticket->priority,
            'created_at' => $ticket->created_at?->toIso8601String(),
            'resolved_at' => $ticket->resolved_at?->toIso8601String(),
        ];

        if ($detailed) {
            $data['replies'] = $ticket->replies?->map(fn ($reply) => [
                'id' => $reply->id,
                'body' => $reply->body,
                'admin_name' => $reply->admin?->name,
                'created_at' => $reply->created_at?->toIso8601String(),
            ])->all() ?? [];
        }

        return $data;
    }
}
