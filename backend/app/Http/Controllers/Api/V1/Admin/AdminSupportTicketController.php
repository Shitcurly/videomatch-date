<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Services\AdminActionLogger;
use App\Services\InAppNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminSupportTicketController extends Controller
{
    public function __construct(
        private AdminActionLogger $audit,
        private InAppNotificationService $notifications,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', 'open');

        $tickets = SupportTicket::query()
            ->with(['user:id,name,email', 'assignedAdmin:id,name'])
            ->when(
                in_array($status, ['open', 'in_progress', 'resolved', 'closed'], true),
                fn ($q) => $q->where('status', $status),
            )
            ->orderByRaw("CASE priority WHEN 'P0' THEN 1 WHEN 'P1' THEN 2 WHEN 'P2' THEN 3 ELSE 4 END")
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (SupportTicket $ticket) => $this->payload($ticket));

        return response()->json(['data' => $tickets]);
    }

    public function show(int $id): JsonResponse
    {
        $ticket = SupportTicket::query()
            ->with([
                'user:id,name,email,status',
                'assignedAdmin:id,name',
                'replies' => fn ($q) => $q->with(['admin:id,name', 'user:id,name'])->orderBy('id'),
            ])
            ->findOrFail($id);

        return response()->json(['data' => $this->payload($ticket, detailed: true)]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(['open', 'in_progress', 'resolved', 'closed'])],
            'priority' => ['sometimes', Rule::in(['P0', 'P1', 'P2', 'P3'])],
        ]);

        $ticket = SupportTicket::findOrFail($id);
        $updates = $data;

        if (isset($data['status']) && in_array($data['status'], ['resolved', 'closed'], true)) {
            $updates['resolved_at'] = now();
        }

        $ticket->update($updates);

        $this->audit->log($request, 'support_ticket.updated', 'support_ticket', $ticket->id, $updates);

        return response()->json([
            'data' => $this->payload($ticket->fresh(['user:id,name,email', 'assignedAdmin:id,name'])),
        ]);
    }

    public function assign(Request $request, int $id): JsonResponse
    {
        $admin = $request->attributes->get('admin_user');
        if (! $admin instanceof AdminUser) {
            return response()->json(['message' => 'Assignment requires admin auth.'], 403);
        }

        $ticket = SupportTicket::findOrFail($id);
        $ticket->update([
            'assigned_admin_id' => $admin->id,
            'status' => $ticket->status === 'open' ? 'in_progress' : $ticket->status,
        ]);

        $this->audit->log($request, 'support_ticket.assigned', 'support_ticket', $ticket->id);

        return response()->json(['data' => $this->payload($ticket->fresh(['assignedAdmin:id,name']))]);
    }

    public function reply(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
            'is_internal' => ['sometimes', 'boolean'],
        ]);

        $admin = $request->attributes->get('admin_user');
        if (! $admin instanceof AdminUser) {
            return response()->json(['message' => 'Reply requires admin auth.'], 403);
        }

        $ticket = SupportTicket::findOrFail($id);

        SupportTicketReply::create([
            'support_ticket_id' => $ticket->id,
            'admin_user_id' => $admin->id,
            'body' => $data['body'],
            'is_internal' => $data['is_internal'] ?? false,
        ]);

        if ($ticket->status === 'open') {
            $ticket->update(['status' => 'in_progress']);
        }

        if (! ($data['is_internal'] ?? false)) {
            $this->notifications->sendToId(
                $ticket->user_id,
                'support',
                'Support reply',
                'New response on '.$ticket->ticket_number,
                '/settings',
                ['support_ticket_id' => $ticket->id],
            );
        }

        return response()->json([
            'message' => 'Reply added.',
            'data' => $this->payload($ticket->fresh([
                'user:id,name,email',
                'replies' => fn ($q) => $q->with(['admin:id,name'])->orderBy('id'),
            ]), detailed: true),
        ]);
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
            'user' => $ticket->user ? [
                'id' => $ticket->user->id,
                'name' => $ticket->user->name,
                'email' => $ticket->user->email,
                'status' => $ticket->user->status ?? 'active',
            ] : null,
            'assigned_admin' => $ticket->assignedAdmin ? [
                'id' => $ticket->assignedAdmin->id,
                'name' => $ticket->assignedAdmin->name,
            ] : null,
        ];

        if ($detailed) {
            $data['replies'] = $ticket->replies?->map(fn (SupportTicketReply $reply) => [
                'id' => $reply->id,
                'body' => $reply->body,
                'is_internal' => $reply->is_internal,
                'admin_name' => $reply->admin?->name,
                'created_at' => $reply->created_at?->toIso8601String(),
            ])->all() ?? [];
        }

        return $data;
    }
}
