<?php

namespace App\Services;

use App\Models\ModerationCase;
use App\Models\SafetyReport;

class ModerationCaseService
{
    public function createFromReport(SafetyReport $report): ModerationCase
    {
        $case = ModerationCase::create([
            'case_number' => $this->nextCaseNumber(),
            'type' => 'safety_report',
            'status' => 'open',
            'priority' => $report->priority ?? 'P2',
            'subject_user_id' => $report->reported_id,
            'reporter_user_id' => $report->reporter_id,
            'summary' => $report->reason.($report->details ? ': '.$report->details : ''),
            'sla_due_at' => $this->slaDueAtForPriority($report->priority ?? 'P2'),
        ]);

        $report->update(['moderation_case_id' => $case->id]);

        return $case;
    }

    public function syncCaseFromReport(SafetyReport $report): void
    {
        $case = $report->moderationCase;

        if (! $case) {
            return;
        }

        $status = match ($report->status) {
            'open' => 'open',
            'reviewed' => 'in_review',
            'actioned' => 'actioned',
            'dismissed' => 'dismissed',
            default => $case->status,
        };

        $case->update([
            'status' => $status,
            'priority' => $report->priority ?? $case->priority,
            'assigned_admin_id' => $report->assigned_admin_id ?? $case->assigned_admin_id,
            'internal_notes' => $report->internal_notes ?? $case->internal_notes,
            'closed_at' => in_array($status, ['actioned', 'dismissed'], true) ? now() : null,
        ]);
    }

    private function nextCaseNumber(): string
    {
        $year = now()->format('Y');
        $count = ModerationCase::query()->whereYear('created_at', $year)->count() + 1;

        return sprintf('CASE-%s-%06d', $year, $count);
    }

    private function slaDueAtForPriority(string $priority): \Illuminate\Support\Carbon
    {
        $hours = match ($priority) {
            'P0' => 4,
            'P1' => 24,
            'P2' => 72,
            default => 168,
        };

        return now()->addHours($hours);
    }
}
