<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\MeetLinkShared;
use App\Events\MessageSent;
use App\Http\Controllers\Controller;
use App\Http\Resources\MeetLinkResource;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\MeetLink;
use App\Models\Message;
use App\Services\DailyVideoService;
use App\Services\InAppNotificationService;
use App\Services\SafetyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Throwable;

class MeetLinkController extends Controller
{
    public function __construct(
        private DailyVideoService $daily,
        private InAppNotificationService $notifications,
        private SafetyService $safety,
    ) {}

    public function index(Request $request, int $conversationId): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $conversationId);

        $links = MeetLink::query()
            ->where('conversation_id', $conversation->id)
            ->active()
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => MeetLinkResource::collection($links),
        ]);
    }

    public function store(Request $request, int $conversationId): JsonResponse
    {
        $user = $request->user();
        $conversation = $this->authorizeConversation($request, $conversationId);

        if ($conversation->closed_at) {
            return response()->json(['message' => 'This conversation is closed.'], 422);
        }

        $recipientId = $conversation->match->otherUserId($user->id);
        if ($this->safety->isBlockedBetween($user->id, $recipientId)) {
            return response()->json(['message' => 'Video calling is unavailable for this conversation.'], 403);
        }

        $this->ensureRateLimit($user->id);

        $data = $request->validate([
            'expires_in_minutes' => ['nullable', 'integer', 'min:15', 'max:10080'],
        ]);

        if (! $this->daily->isConfigured()) {
            return response()->json([
                'message' => 'Video calling is not configured.',
            ], 503);
        }

        $lock = Cache::lock('conversation-video-call:'.$conversation->id, 20);
        if (! $lock->get()) {
            return response()->json([
                'message' => 'A video call is already being created. Please wait.',
            ], 409);
        }

        try {
            $activeCount = MeetLink::query()
                ->where('conversation_id', $conversation->id)
                ->where('provider', 'daily')
                ->active()
                ->count();

            if ($activeCount >= 1) {
                return response()->json([
                    'message' => 'This conversation already has an active video call.',
                ], 422);
            }

            $expiresAt = isset($data['expires_in_minutes'])
                ? now()->addMinutes((int) $data['expires_in_minutes'])
                : now()->addHours((int) config('videomatch.meet_link_default_ttl_hours', 24));

            $requestedRoomName = 'videomatch-chat-'.$conversation->id.'-'.Str::lower(Str::random(8));
            $room = $this->daily->createConversationRoom($requestedRoomName, $expiresAt);

            if (! $room || empty($room['url'])) {
                return response()->json([
                    'message' => 'Could not create the private video room. Please try again.',
                ], 502);
            }

            $creatorName = $user->first_name ?? $user->name;
            $body = "{$creatorName} started a private video call.";

            try {
                [$meetLink, $message] = DB::transaction(function () use (
                    $conversation,
                    $user,
                    $room,
                    $requestedRoomName,
                    $expiresAt,
                    $body,
                ): array {
                    $meetLink = MeetLink::create([
                        'conversation_id' => $conversation->id,
                        'created_by_user_id' => $user->id,
                        'provider' => 'daily',
                        'room_name' => $room['name'] ?? $requestedRoomName,
                        'url' => $room['url'],
                        'meeting_code' => null,
                        'expires_at' => $expiresAt,
                    ]);

                    $message = Message::create([
                        'conversation_id' => $conversation->id,
                        'user_id' => $user->id,
                        'body' => $body,
                        'type' => 'meet_link',
                        'meet_link_id' => $meetLink->id,
                    ]);

                    $conversation->update(['last_message_at' => now()]);

                    return [$meetLink, $message];
                });
            } catch (Throwable $exception) {
                $this->daily->deleteRoom($room['name'] ?? $requestedRoomName);
                throw $exception;
            }

            $message->load('meetLink');
            broadcast(new MessageSent($message, $recipientId));
            broadcast(new MeetLinkShared($meetLink, $recipientId, $creatorName));

            $this->notifications->sendToId(
                $recipientId,
                'meet_link',
                'Video call',
                $body,
                "/messages/{$conversation->id}",
                ['conversation_id' => $conversation->id, 'meet_link_id' => $meetLink->id],
            );

            return response()->json([
                'message' => 'Private video call created.',
                'data' => new MeetLinkResource($meetLink),
                'chat_message' => new MessageResource($message),
            ], 201);
        } finally {
            $lock->release();
        }
    }

    public function join(Request $request, int $conversationId, int $linkId): JsonResponse
    {
        $user = $request->user();
        $conversation = $this->authorizeConversation($request, $conversationId);

        if ($conversation->closed_at) {
            return response()->json(['message' => 'This conversation is closed.'], 422);
        }

        $recipientId = $conversation->match->otherUserId($user->id);
        if ($this->safety->isBlockedBetween($user->id, $recipientId)) {
            return response()->json(['message' => 'Video calling is unavailable for this conversation.'], 403);
        }

        $meetLink = MeetLink::query()
            ->where('conversation_id', $conversation->id)
            ->active()
            ->findOrFail($linkId);

        if (($meetLink->provider ?? 'google') !== 'daily' || ! $meetLink->room_name) {
            return response()->json(['message' => 'This is not an embedded Daily video call.'], 422);
        }

        $token = $this->daily->createMeetingToken(
            $meetLink->room_name,
            $user->id,
            $user->first_name ?? $user->name,
            $meetLink->expires_at,
            (int) config('daily.conversation_token_ttl_minutes', 60),
        );

        if (! $token) {
            return response()->json([
                'message' => 'Could not authorize the video call. Please try again.',
            ], 502);
        }

        return response()->json([
            'data' => [
                'provider' => 'daily',
                'room_url' => $meetLink->url,
                'token' => $token,
            ],
        ]);
    }

    public function destroy(Request $request, int $conversationId, int $linkId): JsonResponse
    {
        $user = $request->user();
        $conversation = $this->authorizeConversation($request, $conversationId);

        $meetLink = MeetLink::query()
            ->where('conversation_id', $conversation->id)
            ->where('id', $linkId)
            ->firstOrFail();

        if ($meetLink->created_by_user_id !== $user->id) {
            return response()->json(['message' => 'Only the creator can revoke this link.'], 403);
        }

        $meetLink->update(['revoked_at' => now()]);

        if (($meetLink->provider ?? 'google') === 'daily'
            && $meetLink->room_name
            && ! $this->daily->deleteRoom($meetLink->room_name)) {
            return response()->json([
                'message' => 'The call is closed locally, but remote cleanup must be retried.',
            ], 502);
        }

        return response()->json(['message' => 'Meet link revoked.']);
    }

    private function authorizeConversation(Request $request, int $id): Conversation
    {
        $userId = $request->user()->id;

        return Conversation::query()
            ->whereHas('match', fn ($q) => $q->where('user_one_id', $userId)->orWhere('user_two_id', $userId))
            ->with(['match.userOne', 'match.userTwo'])
            ->findOrFail($id);
    }

    private function ensureRateLimit(int $userId): void
    {
        $key = 'meet-link:'.$userId;

        if (RateLimiter::tooManyAttempts($key, 10)) {
            abort(429, 'Too many Meet links created. Try again later.');
        }

        RateLimiter::hit($key, 3600);
    }
}
