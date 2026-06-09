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
use App\Services\GoogleMeetService;
use App\Services\InAppNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use InvalidArgumentException;

class MeetLinkController extends Controller
{
    public function __construct(
        private GoogleMeetService $googleMeet,
        private InAppNotificationService $notifications,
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

        $this->ensureRateLimit($user->id);

        $data = $request->validate([
            'url' => ['required_without:meeting_code', 'nullable', 'string', 'max:512'],
            'meeting_code' => ['required_without:url', 'nullable', 'string', 'max:32'],
            'expires_in_minutes' => ['nullable', 'integer', 'min:15', 'max:10080'],
            'notify_message' => ['nullable', 'string', 'max:500'],
        ]);

        $activeCount = MeetLink::query()
            ->where('conversation_id', $conversation->id)
            ->active()
            ->count();

        if ($activeCount >= 3) {
            return response()->json([
                'message' => 'This conversation already has the maximum number of active Meet links. Revoke one first.',
            ], 422);
        }

        try {
            $parsed = isset($data['meeting_code'])
                ? $this->googleMeet->urlFromCode($data['meeting_code'])
                : $this->googleMeet->parseMeetUrl($data['url']);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $expiresAt = isset($data['expires_in_minutes'])
            ? now()->addMinutes((int) $data['expires_in_minutes'])
            : now()->addHours((int) config('videomatch.meet_link_default_ttl_hours', 24));

        $meetLink = MeetLink::create([
            'conversation_id' => $conversation->id,
            'created_by_user_id' => $user->id,
            'url' => $parsed['url'],
            'meeting_code' => $parsed['meeting_code'],
            'expires_at' => $expiresAt,
        ]);

        $creatorName = $user->first_name ?? $user->name;
        $body = $data['notify_message'] ?? "{$creatorName} shared a Google Meet link for your video chat.";

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $user->id,
            'body' => $this->googleMeet->sanitizeMessageBody($body),
            'type' => 'meet_link',
            'meet_link_id' => $meetLink->id,
        ]);

        $conversation->update(['last_message_at' => now()]);

        $recipientId = $conversation->match->otherUserId($user->id);

        $message->load('meetLink');
        broadcast(new MessageSent($message, $recipientId));
        broadcast(new MeetLinkShared($meetLink, $recipientId, $creatorName));

        $this->notifications->sendToId(
            $recipientId,
            'meet_link',
            'Google Meet link',
            $body,
            "/messages/{$conversation->id}",
            ['conversation_id' => $conversation->id, 'meet_link_id' => $meetLink->id],
        );

        return response()->json([
            'message' => 'Google Meet link shared.',
            'data' => new MeetLinkResource($meetLink),
            'chat_message' => new MessageResource($message),
        ], 201);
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
