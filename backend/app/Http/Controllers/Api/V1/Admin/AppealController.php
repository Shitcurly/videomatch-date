<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AccountAppeal;
use App\Models\AdminUser;
use App\Services\AdminActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AppealController extends Controller
{
    public function __construct(private AdminActionLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', 'open');

        $appeals = AccountAppeal::query()
            ->when(
                in_array($status, ['open', 'approved', 'denied'], true),
                fn ($q) => $q->where('status', $status),
            )
            ->with(['user:id,name,email,status,status_reason', 'reviewedByAdmin:id,name'])
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (AccountAppeal $appeal) => $this->payload($appeal));

        return response()->json(['data' => $appeals]);
    }

    public function show(int $id): JsonResponse
    {
        $appeal = AccountAppeal::query()
            ->with(['user:id,name,email,status,status_reason,suspended_until', 'reviewedByAdmin:id,name'])
            ->findOrFail($id);

        return response()->json(['data' => $this->payload($appeal, detailed: true)]);
    }

    public function resolve(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in(['approved', 'denied'])],
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $appeal = AccountAppeal::with('user')->findOrFail($id);
        if ($appeal->status !== 'open') {
            return response()->json(['message' => 'Appeal already resolved.'], 422);
        }

        $admin = $request->attributes->get('admin_user');
        $status = $data['decision'] === 'approved' ? 'approved' : 'denied';

        $appeal->update([
            'status' => $status,
            'admin_notes' => $data['admin_notes'] ?? null,
            'reviewed_by_admin_id' => $admin instanceof AdminUser ? $admin->id : null,
            'resolved_at' => now(),
        ]);

        if ($data['decision'] === 'approved' && $appeal->user) {
            $appeal->user->update([
                'status' => 'active',
                'status_reason' => null,
                'suspended_until' => null,
            ]);
        }

        $this->audit->log(
            $request,
            'appeal.resolved',
            'account_appeal',
            $appeal->id,
            ['decision' => $data['decision']],
        );

        return response()->json([
            'message' => 'Appeal resolved.',
            'data' => $this->payload($appeal->fresh(['user', 'reviewedByAdmin'])),
        ]);
    }

    private function payload(AccountAppeal $appeal, bool $detailed = false): array
    {
        $data = [
            'id' => $appeal->id,
            'reason' => $appeal->reason,
            'status' => $appeal->status,
            'admin_notes' => $appeal->admin_notes,
            'user' => $appeal->user ? [
                'id' => $appeal->user->id,
                'name' => $appeal->user->name,
                'email' => $appeal->user->email,
                'status' => $appeal->user->status ?? 'active',
                'status_reason' => $appeal->user->status_reason,
            ] : null,
            'reviewed_by_admin' => $appeal->reviewedByAdmin ? [
                'id' => $appeal->reviewedByAdmin->id,
                'name' => $appeal->reviewedByAdmin->name,
            ] : null,
            'created_at' => $appeal->created_at?->toIso8601String(),
            'resolved_at' => $appeal->resolved_at?->toIso8601String(),
        ];

        if ($detailed && $appeal->user) {
            $data['user']['suspended_until'] = $appeal->user->suspended_until?->toIso8601String();
        }

        return $data;
    }
}
