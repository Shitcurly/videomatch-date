<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiModerationFlag;
use App\Models\User;
use App\Services\AdminActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminAiModerationController extends Controller
{
    public function __construct(private AdminActionLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', 'open');

        $flags = AiModerationFlag::query()
            ->with(['user:id,name,email,status', 'conversation:id'])
            ->when(
                in_array($status, ['open', 'reviewed', 'dismissed', 'actioned'], true),
                fn ($q) => $q->where('status', $status),
            )
            ->orderByDesc('score')
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (AiModerationFlag $flag) => $this->payload($flag));

        return response()->json(['data' => $flags]);
    }

    public function decide(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in(['reviewed', 'dismissed', 'actioned'])],
        ]);

        $flag = AiModerationFlag::with('user')->findOrFail($id);
        $admin = $request->attributes->get('admin_user');

        $flag->update([
            'status' => $data['decision'],
            'reviewed_by_admin_id' => $admin?->id,
            'reviewed_at' => now(),
        ]);

        if ($data['decision'] === 'actioned') {
            $this->shadowbanFlaggedUser($request, $flag);
        }

        $this->audit->log(
            $request,
            'ai_flag.decided',
            'ai_moderation_flag',
            $flag->id,
            ['decision' => $data['decision']],
        );

        return response()->json(['data' => $this->payload($flag->fresh(['user:id,name,email,status']))]);
    }

    private function shadowbanFlaggedUser(Request $request, AiModerationFlag $flag): void
    {
        $user = $flag->user;
        if (! $user) {
            return;
        }

        $current = $user->status ?? 'active';
        if (in_array($current, ['shadowbanned', 'banned'], true)) {
            return;
        }

        $reason = sprintf('AI moderation flag #%d (%s)', $flag->id, $flag->flag_type);

        $user->update([
            'status' => 'shadowbanned',
            'status_reason' => $reason,
            'suspended_until' => null,
        ]);

        $this->audit->log(
            $request,
            'user.status_updated',
            'user',
            $user->id,
            [
                'previous_status' => $current,
                'new_status' => 'shadowbanned',
                'reason' => $reason,
                'source' => 'ai_moderation_flag',
                'ai_moderation_flag_id' => $flag->id,
            ],
        );
    }

    private function payload(AiModerationFlag $flag): array
    {
        return [
            'id' => $flag->id,
            'message_id' => $flag->message_id,
            'conversation_id' => $flag->conversation_id,
            'flag_type' => $flag->flag_type,
            'score' => $flag->score,
            'status' => $flag->status,
            'signals' => $flag->signals ?? [],
            'snippet' => $flag->snippet,
            'created_at' => $flag->created_at?->toIso8601String(),
            'user' => $flag->user ? [
                'id' => $flag->user->id,
                'name' => $flag->user->name,
                'email' => $flag->user->email,
                'status' => $flag->user->status ?? 'active',
            ] : null,
        ];
    }
}
