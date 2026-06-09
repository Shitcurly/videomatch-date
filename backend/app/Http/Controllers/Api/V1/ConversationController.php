<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\MessageReactionUpdated;
use App\Events\MessagesRead;
use App\Events\MessageSent;
use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationDetailResource;
use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\InAppNotificationService;
use App\Services\SafetyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConversationController extends Controller
{
    public function __construct(
        private InAppNotificationService $notifications,
        private SafetyService $safety,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $conversations = Conversation::query()
            ->whereHas('match', fn ($q) => $q->where('user_one_id', $userId)->orWhere('user_two_id', $userId))
            ->with([
                'match.userOne.profile',
                'match.userTwo.profile',
                'latestMessage',
            ])
            ->withCount([
                'messages as unread_count' => fn ($q) => $q
                    ->where('user_id', '!=', $userId)
                    ->whereNull('read_at'),
            ])
            ->get()
            ->sortByDesc(fn (Conversation $c) => $this->inboxPriority($c, $userId))
            ->values();

        return response()->json([
            'data' => ConversationResource::collection($conversations),
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);
        $conversation->load(['match.userOne.profile', 'match.userTwo.profile', 'latestMessage']);
        $conversation->loadCount('messages');

        return response()->json([
            'data' => new ConversationDetailResource($conversation),
        ]);
    }

    public function messages(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $messages = $conversation->messages()
            ->with(['meetLink', 'reactions', 'replyTo'])
            ->orderBy('created_at')
            ->get();

        $this->markMessagesRead($conversation, $request->user()->id);

        return response()->json([
            'data' => MessageResource::collection($messages),
        ]);
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $this->markMessagesRead($conversation, $request->user()->id);

        return response()->json(['message' => 'Marked as read.']);
    }

    /**
     * Mark the other participant's unread messages as read and broadcast a
     * read receipt so the sender's UI updates in real time.
     */
    private function markMessagesRead(Conversation $conversation, int $readerId): void
    {
        $updated = $conversation->messages()
            ->where('user_id', '!=', $readerId)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        if ($updated > 0) {
            broadcast(new MessagesRead($conversation->id, $readerId, now()->toIso8601String()));
        }
    }

    public function send(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        if ($conversation->closed_at) {
            return response()->json(['message' => 'This conversation is closed.'], 422);
        }

        $recipientId = $conversation->match->otherUserId($request->user()->id);

        if ($this->safety->isBlockedBetween($request->user()->id, $recipientId)) {
            return response()->json([
                'message' => 'You can no longer message this person.',
            ], 403);
        }

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
            'reply_to_message_id' => ['nullable', 'integer'],
        ]);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $request->user()->id,
            'body' => $data['body'],
            'type' => 'text',
            'reply_to_message_id' => $this->resolveReplyTo($conversation, $data['reply_to_message_id'] ?? null),
        ]);

        $conversation->update(['last_message_at' => now()]);

        $message->load('replyTo');
        broadcast(new MessageSent($message, $recipientId));

        $this->notifications->sendToId(
            $recipientId,
            'message',
            'New message',
            $message->body,
            "/messages/{$conversation->id}",
            ['conversation_id' => $conversation->id],
        );

        return response()->json([
            'data' => new MessageResource($message),
        ], 201);
    }

    public function sendAttachment(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        if ($conversation->closed_at) {
            return response()->json(['message' => 'This conversation is closed.'], 422);
        }

        $recipientId = $conversation->match->otherUserId($request->user()->id);

        if ($this->safety->isBlockedBetween($request->user()->id, $recipientId)) {
            return response()->json([
                'message' => 'You can no longer message this person.',
            ], 403);
        }

        $request->validate([
            'file' => [
                'required',
                'file',
                'mimes:jpeg,jpg,png,gif,webp,mp3,wav,ogg,webm,m4a,aac',
                'max:16384',
            ],
            'caption' => ['nullable', 'string', 'max:2000'],
        ]);

        $file = $request->file('file');
        $isAudio = str_starts_with((string) $file->getClientMimeType(), 'audio/')
            || in_array(strtolower((string) $file->getClientOriginalExtension()), ['mp3', 'wav', 'ogg', 'webm', 'm4a', 'aac'], true);
        $type = $isAudio ? 'voice' : 'image';

        $path = $file->store("conversations/{$conversation->id}", 'public');

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $request->user()->id,
            'body' => $request->input('caption') ?: '',
            'type' => $type,
            'attachment_path' => $path,
            'attachment_mime' => $file->getClientMimeType(),
            'attachment_name' => $file->getClientOriginalName(),
            'attachment_size' => $file->getSize(),
        ]);

        $conversation->update(['last_message_at' => now()]);

        broadcast(new MessageSent($message, $recipientId));

        $this->notifications->sendToId(
            $recipientId,
            'message',
            $isAudio ? 'New voice message' : 'New photo',
            $isAudio ? 'Sent you a voice message' : 'Sent you a photo',
            "/messages/{$conversation->id}",
            ['conversation_id' => $conversation->id],
        );

        return response()->json([
            'data' => new MessageResource($message),
        ], 201);
    }

    public function react(Request $request, int $id, int $messageId): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $data = $request->validate([
            'emoji' => ['required', 'string', 'max:16'],
        ]);

        $message = $conversation->messages()->whereKey($messageId)->firstOrFail();

        $existing = $message->reactions()
            ->where('user_id', $request->user()->id)
            ->where('emoji', $data['emoji'])
            ->first();

        if ($existing) {
            $existing->delete();
        } else {
            $message->reactions()->create([
                'user_id' => $request->user()->id,
                'emoji' => $data['emoji'],
            ]);
        }

        broadcast(new MessageReactionUpdated($message));

        return response()->json([
            'data' => new MessageResource($message->fresh()->load(['reactions', 'replyTo', 'meetLink'])),
        ]);
    }

    private function resolveReplyTo(Conversation $conversation, ?int $replyToId): ?int
    {
        if (! $replyToId) {
            return null;
        }

        $belongs = $conversation->messages()->whereKey($replyToId)->exists();

        return $belongs ? $replyToId : null;
    }

    public function close(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $templates = [
            'I appreciated meeting you, but I do not feel a romantic connection. Wishing you the best.',
            'Thank you for the conversation — I am going to explore other connections.',
            'You seem wonderful; I do not think we are the right fit. Take care.',
        ];

        $body = $request->validate([
            'body' => ['nullable', 'string', 'max:500'],
        ])['body'] ?? $templates[array_rand($templates)];

        Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $request->user()->id,
            'body' => $body,
            'type' => 'closure',
        ]);

        $conversation->update([
            'closed_at' => now(),
            'last_message_at' => now(),
        ]);

        $recipientId = $conversation->match->otherUserId($request->user()->id);
        $closureMessage = Message::query()
            ->where('conversation_id', $conversation->id)
            ->where('type', 'closure')
            ->latest('id')
            ->first();

        if ($closureMessage) {
            broadcast(new MessageSent($closureMessage, $recipientId));

            $this->notifications->sendToId(
                $recipientId,
                'message',
                'Conversation update',
                $closureMessage->body,
                "/messages/{$conversation->id}",
                ['conversation_id' => $conversation->id],
            );
        }

        return response()->json(['message' => 'Conversation closed with kindness.']);
    }

    public function starters(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);
        $userId = $request->user()->id;
        $otherId = $conversation->match->otherUserId($userId);
        $other = $conversation->match->user_one_id === $otherId
            ? $conversation->match->userOne
            : $conversation->match->userTwo;

        $name = $other->first_name ?? 'there';

        return response()->json([
            'data' => [
                "What caught your attention on my intro reel, {$name}?",
                'I would love to hear what you are looking for right now — no pressure.',
                'If you could plan a perfect first video chat, what would we do?',
            ],
        ]);
    }

    private function inboxPriority(Conversation $conversation, int $userId): int
    {
        $unread = (int) ($conversation->unread_count ?? 0);
        $lastMessage = $conversation->relationLoaded('latestMessage')
            ? $conversation->latestMessage
            : null;

        $yourTurn = ! $conversation->closed_at && (
            ! $lastMessage
            || $lastMessage->type === 'system'
            || $lastMessage->user_id !== $userId
        );

        $priority = $conversation->last_message_at?->getTimestamp() ?? 0;

        if ($yourTurn) {
            $priority += 100_000_000_000;
        }

        if ($unread > 0) {
            $priority += 1_000_000_000_000;
        }

        return $priority;
    }

    private function authorizeConversation(Request $request, int $id): Conversation
    {
        $userId = $request->user()->id;

        return Conversation::query()
            ->whereHas('match', fn ($q) => $q->where('user_one_id', $userId)->orWhere('user_two_id', $userId))
            ->with(['match.userOne', 'match.userTwo'])
            ->findOrFail($id);
    }
}
