<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ModerationCase;
use App\Services\AdminActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ModerationCaseController extends Controller
{
    public function __construct(private AdminActionLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $priority = $request->query('priority');

        $cases = ModerationCase::query()
            ->with(['subject:id,name,email,status', 'reporter:id,name,email', 'assignedAdmin:id,name'])
            ->when(
                in_array($status, ['open', 'in_review', 'actioned', 'dismissed', 'escalated'], true),
                fn ($q) => $q->where('status', $status),
            )
            ->when(
                in_array($priority, ['P0', 'P1', 'P2', 'P3'], true),
                fn ($q) => $q->where('priority', $priority),
            )
            ->orderByRaw("CASE priority WHEN 'P0' THEN 1 WHEN 'P1' THEN 2 WHEN 'P2' THEN 3 ELSE 4 END")
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (ModerationCase $case) => $this->payload($case));

        return response()->json(['data' => $cases]);
    }

    public function show(int $id): JsonResponse
    {
        $case = ModerationCase::query()
            ->with([
                'subject:id,name,email,status',
                'reporter:id,name,email',
                'assignedAdmin:id,name',
                'safetyReports',
            ])
            ->findOrFail($id);

        return response()->json(['data' => $this->payload($case, includeReports: true)]);
    }

    public function escalate(Request $request, int $id): JsonResponse
    {
        $case = ModerationCase::findOrFail($id);

        $newPriority = match ($case->priority) {
            'P3', 'P2' => 'P1',
            'P1' => 'P0',
            default => 'P0',
        };

        $case->update([
            'status' => 'escalated',
            'priority' => $newPriority,
            'sla_due_at' => now()->addHours($newPriority === 'P0' ? 2 : 8),
        ]);

        $this->audit->log(
            $request,
            'case.escalated',
            'moderation_case',
            $case->id,
            ['priority' => $newPriority],
        );

        return response()->json([
            'message' => 'Case escalated.',
            'data' => $this->payload($case->fresh([
                'subject:id,name,email,status',
                'reporter:id,name,email',
                'assignedAdmin:id,name',
            ])),
        ]);
    }

    private function payload(ModerationCase $case, bool $includeReports = false): array
    {
        $data = [
            'id' => $case->id,
            'case_number' => $case->case_number,
            'type' => $case->type,
            'status' => $case->status,
            'priority' => $case->priority,
            'summary' => $case->summary,
            'internal_notes' => $case->internal_notes,
            'sla_due_at' => $case->sla_due_at?->toIso8601String(),
            'sla_breached' => $this->isSlaBreached($case),
            'closed_at' => $case->closed_at?->toIso8601String(),
            'created_at' => $case->created_at?->toIso8601String(),
            'subject' => $case->subject ? [
                'id' => $case->subject->id,
                'name' => $case->subject->name,
                'email' => $case->subject->email,
                'status' => $case->subject->status ?? 'active',
            ] : null,
            'reporter' => $case->reporter ? [
                'id' => $case->reporter->id,
                'name' => $case->reporter->name,
                'email' => $case->reporter->email,
            ] : null,
            'assigned_admin' => $case->assignedAdmin ? [
                'id' => $case->assignedAdmin->id,
                'name' => $case->assignedAdmin->name,
            ] : null,
        ];

        if ($includeReports) {
            $data['reports'] = $case->safetyReports->map(fn ($r) => [
                'id' => $r->id,
                'reason' => $r->reason,
                'status' => $r->status,
                'created_at' => $r->created_at?->toIso8601String(),
            ])->all();
        }

        return $data;
    }

    private function isSlaBreached(ModerationCase $case): bool
    {
        if (! $case->sla_due_at) {
            return false;
        }

        return in_array($case->status, ['open', 'in_review', 'escalated'], true)
            && $case->sla_due_at->isPast();
    }
}
