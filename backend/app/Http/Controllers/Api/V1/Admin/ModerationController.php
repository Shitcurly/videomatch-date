<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\Message;
use App\Models\SafetyReport;
use App\Services\AdminActionLogger;
use App\Services\DataAccessLogger;
use App\Services\ModerationCaseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ModerationController extends Controller
{
    public function __construct(
        private AdminActionLogger $audit,
        private ModerationCaseService $cases,
        private DataAccessLogger $dataAccess,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', 'open');
        $priority = $request->query('priority');

        $reports = SafetyReport::query()
            ->when(
                in_array($status, ['open', 'reviewed', 'actioned', 'dismissed'], true),
                fn ($q) => $q->where('status', $status),
            )
            ->when(
                in_array($priority, ['P0', 'P1', 'P2', 'P3'], true),
                fn ($q) => $q->where('priority', $priority),
            )
            ->with([
                'reporter:id,name,email',
                'reported:id,name,email',
                'assignedAdmin:id,name,email',
                'moderationCase',
            ])
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (SafetyReport $report) => $this->reportPayload($report));

        return response()->json(['data' => $reports]);
    }

    public function show(int $id): JsonResponse
    {
        $report = SafetyReport::query()
            ->with([
                'reporter:id,name,email',
                'reported:id,name,email,status',
                'assignedAdmin:id,name,email',
                'reviewedByAdmin:id,name,email',
                'conversation:id,match_id',
                'moderationCase',
            ])
            ->findOrFail($id);

        return response()->json(['data' => $this->reportPayload($report, detailed: true)]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(['open', 'reviewed', 'actioned', 'dismissed'])],
            'priority' => ['sometimes', Rule::in(['P0', 'P1', 'P2', 'P3'])],
            'internal_notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ]);

        $report = SafetyReport::findOrFail($id);
        $previous = $report->only(['status', 'priority', 'internal_notes']);

        $updates = [];
        if (array_key_exists('status', $data)) {
            $updates['status'] = $data['status'];
            $updates['reviewed_at'] = $data['status'] === 'open' ? null : now();
            if ($data['status'] !== 'open') {
                $admin = $request->attributes->get('admin_user');
                if ($admin instanceof AdminUser) {
                    $updates['reviewed_by_admin_id'] = $admin->id;
                }
            }
        }
        if (array_key_exists('priority', $data)) {
            $updates['priority'] = $data['priority'];
        }
        if (array_key_exists('internal_notes', $data)) {
            $updates['internal_notes'] = $data['internal_notes'];
        }

        $report->update($updates);
        $this->cases->syncCaseFromReport($report->fresh());

        $this->audit->log(
            $request,
            'report.updated',
            'safety_report',
            $report->id,
            ['previous' => $previous, 'updates' => $updates],
        );

        return response()->json([
            'message' => 'Report updated.',
            'data' => $this->reportPayload($report->fresh([
                'reporter:id,name,email',
                'reported:id,name,email',
                'assignedAdmin:id,name,email',
                'reviewedByAdmin:id,name,email',
                'moderationCase',
            ])),
        ]);
    }

    public function assign(Request $request, int $id): JsonResponse
    {
        $admin = $request->attributes->get('admin_user');
        if (! $admin instanceof AdminUser) {
            return response()->json(['message' => 'Assignment requires admin user auth.'], 403);
        }

        $report = SafetyReport::findOrFail($id);
        $report->update(['assigned_admin_id' => $admin->id]);
        $this->cases->syncCaseFromReport($report->fresh());

        $this->audit->log(
            $request,
            'report.assigned',
            'safety_report',
            $report->id,
            ['assigned_admin_id' => $admin->id],
        );

        return response()->json([
            'message' => 'Report assigned.',
            'data' => $this->reportPayload($report->fresh([
                'assignedAdmin:id,name,email',
                'moderationCase',
            ])),
        ]);
    }

    public function messages(Request $request, int $id): JsonResponse
    {
        $report = SafetyReport::findOrFail($id);
        if (! $report->conversation_id) {
            return response()->json(['data' => []]);
        }

        $messages = Message::query()
            ->where('conversation_id', $report->conversation_id)
            ->with('user:id,name,first_name')
            ->orderBy('id')
            ->limit(200)
            ->get()
            ->map(fn (Message $message) => [
                'id' => $message->id,
                'user_id' => $message->user_id,
                'sender_name' => $message->user?->first_name ?? $message->user?->name ?? 'User',
                'body' => $message->deleted_at ? '[deleted]' : $message->body,
                'type' => $message->type,
                'attachment' => $message->attachmentPayload(),
                'created_at' => $message->created_at?->toIso8601String(),
                'deleted_at' => $message->deleted_at?->toIso8601String(),
            ]);

        $this->dataAccess->logMessageTranscript($request, $report, $messages->count());

        return response()->json(['data' => $messages]);
    }

    private function reportPayload(SafetyReport $report, bool $detailed = false): array
    {
        $payload = [
            'id' => $report->id,
            'moderation_case_id' => $report->moderation_case_id,
            'reason' => $report->reason,
            'details' => $report->details,
            'status' => $report->status,
            'priority' => $report->priority ?? 'P2',
            'conversation_id' => $report->conversation_id,
            'internal_notes' => $report->internal_notes,
            'reporter' => $report->reporter ? [
                'id' => $report->reporter->id,
                'name' => $report->reporter->name,
                'email' => $report->reporter->email,
            ] : null,
            'reported' => $report->reported ? [
                'id' => $report->reported->id,
                'name' => $report->reported->name,
                'email' => $report->reported->email,
                'status' => $report->reported->status ?? 'active',
            ] : null,
            'assigned_admin' => $report->assignedAdmin ? [
                'id' => $report->assignedAdmin->id,
                'name' => $report->assignedAdmin->name,
            ] : null,
            'reviewed_by_admin' => $report->reviewedByAdmin ? [
                'id' => $report->reviewedByAdmin->id,
                'name' => $report->reviewedByAdmin->name,
            ] : null,
            'created_at' => $report->created_at?->toIso8601String(),
            'reviewed_at' => $report->reviewed_at?->toIso8601String(),
            ...$this->slaPayload($report),
        ];

        if ($detailed) {
            $payload['reported_user_status'] = $report->reported->status ?? 'active';
        }

        return $payload;
    }

    /** @return array{sla_due_at: ?string, sla_breached: bool, case_number: ?string} */
    private function slaPayload(SafetyReport $report): array
    {
        $case = $report->relationLoaded('moderationCase')
            ? $report->moderationCase
            : $report->moderationCase()->first();

        if (! $case || ! $case->sla_due_at) {
            return [
                'sla_due_at' => null,
                'sla_breached' => false,
                'case_number' => $case?->case_number,
            ];
        }

        $breached = in_array($case->status, ['open', 'in_review', 'escalated'], true)
            && $case->sla_due_at->isPast();

        return [
            'sla_due_at' => $case->sla_due_at->toIso8601String(),
            'sla_breached' => $breached,
            'case_number' => $case->case_number,
        ];
    }
}
