<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\User;
use App\Services\SafetyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SafetyController extends Controller
{
    public function __construct(
        private SafetyService $safety,
    ) {}

    public function block(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        if ((int) $data['user_id'] === $request->user()->id) {
            return response()->json(['message' => 'You cannot block yourself.'], 422);
        }

        $this->safety->block($request->user(), (int) $data['user_id']);

        return response()->json(['message' => 'User blocked.']);
    }

    public function unblock(Request $request, int $userId): JsonResponse
    {
        $this->safety->unblock($request->user(), $userId);

        return response()->json(['message' => 'User unblocked.']);
    }

    public function report(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'reason' => ['required', 'string', Rule::in([
                'harassment',
                'inappropriate_content',
                'spam',
                'scam',
                'fake_profile',
                'underage',
                'other',
            ])],
            'details' => ['nullable', 'string', 'max:1000'],
            'conversation_id' => ['nullable', 'integer'],
        ]);

        if ((int) $data['user_id'] === $request->user()->id) {
            return response()->json(['message' => 'You cannot report yourself.'], 422);
        }

        $conversationId = $this->resolveConversationId($request->user(), $data['conversation_id'] ?? null);

        $this->safety->report(
            $request->user(),
            (int) $data['user_id'],
            $data['reason'],
            $data['details'] ?? null,
            $conversationId,
        );

        return response()->json([
            'message' => 'Report submitted. Our team will review it. The user has been blocked.',
        ], 201);
    }

    private function resolveConversationId(User $user, ?int $conversationId): ?int
    {
        if (! $conversationId) {
            return null;
        }

        $belongs = Conversation::query()
            ->whereHas('match', fn ($q) => $q
                ->where('user_one_id', $user->id)
                ->orWhere('user_two_id', $user->id))
            ->whereKey($conversationId)
            ->exists();

        return $belongs ? $conversationId : null;
    }
}
