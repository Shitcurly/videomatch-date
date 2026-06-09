<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\SafetyReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ModerationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', 'open');

        $reports = SafetyReport::query()
            ->when(
                in_array($status, ['open', 'reviewed', 'actioned', 'dismissed'], true),
                fn ($q) => $q->where('status', $status),
            )
            ->with(['reporter:id,name,email', 'reported:id,name,email'])
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (SafetyReport $report) => [
                'id' => $report->id,
                'reason' => $report->reason,
                'details' => $report->details,
                'status' => $report->status,
                'conversation_id' => $report->conversation_id,
                'reporter' => [
                    'id' => $report->reporter->id,
                    'name' => $report->reporter->name,
                    'email' => $report->reporter->email,
                ],
                'reported' => [
                    'id' => $report->reported->id,
                    'name' => $report->reported->name,
                    'email' => $report->reported->email,
                ],
                'created_at' => $report->created_at->toIso8601String(),
                'reviewed_at' => $report->reviewed_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $reports]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['open', 'reviewed', 'actioned', 'dismissed'])],
        ]);

        $report = SafetyReport::findOrFail($id);
        $report->update([
            'status' => $data['status'],
            'reviewed_at' => $data['status'] === 'open' ? null : now(),
        ]);

        return response()->json(['message' => 'Report updated.']);
    }
}
