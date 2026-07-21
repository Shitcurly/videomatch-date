<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\MessageReactionUpdated;
use App\Events\MessagesRead;
use App\Events\MessageSent;
use App\Events\MessageUpdated;
use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationDetailResource;
use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\ConversationPin;
use App\Models\MeetLink;
use App\Models\Message;
use App\Services\DailyVideoService;
use App\Services\HeuristicContentModerationService;
use App\Services\InAppNotificationService;
use App\Services\SafetyService;
use App\Support\ChatHtmlSanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ConversationController extends Controller
{
    public function __construct(
        private InAppNotificationService $notifications,
        private SafetyService $safety,
        private DailyVideoService $daily,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $search = trim($request->string('q')->toString());

        $query = Conversation::query()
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
            ->withExists([
                'pins as is_pinned' => fn ($q) => $q->where('user_id', $userId),
            ]);

        if ($search !== '') {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($w) use ($like) {
                $w->whereHas('messages', fn ($m) => $m->where('body', 'like', $like))
                    ->orWhereHas('match.userOne', fn ($u) => $u->where('first_name', 'like', $like))
                    ->orWhereHas('match.userTwo', fn ($u) => $u->where('first_name', 'like', $like));
            });
        }

        $conversations = $query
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
        $conversation->setAttribute(
            'is_pinned',
            ConversationPin::query()
                ->where('user_id', $request->user()->id)
                ->where('conversation_id', $conversation->id)
                ->exists(),
        );

        return response()->json([
            'data' => new ConversationDetailResource($conversation),
        ]);
    }

    public function messages(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $sinceId = $request->integer('since_id') ?: null;
        $beforeId = $request->integer('before_id') ?: null;
        $limit = min(max($request->integer('limit', 50), 1), 100);
        $markRead = $request->boolean('mark_read', ! $sinceId && ! $beforeId);

        $base = $conversation->messages()->with(['meetLink', 'reactions', 'replyTo']);

        $hasMore = false;

        if ($sinceId) {
            $messages = (clone $base)
                ->where('id', '>', $sinceId)
                ->orderBy('created_at')
                ->get();
        } elseif ($beforeId) {
            $messages = (clone $base)
                ->where('id', '<', $beforeId)
                ->orderByDesc('id')
                ->limit($limit)
                ->get()
                ->reverse()
                ->values();
            $hasMore = $messages->count() === $limit;
        } else {
            $batch = (clone $base)
                ->orderByDesc('id')
                ->limit($limit + 1)
                ->get();

            $hasMore = $batch->count() > $limit;
            $messages = ($hasMore ? $batch->take($limit) : $batch)->reverse()->values();
        }

        if ($markRead) {
            $conversationId = $conversation->id;
            $readerId = $request->user()->id;
            defer(function () use ($conversationId, $readerId): void {
                $fresh = Conversation::query()->find($conversationId);
                if ($fresh) {
                    $this->markMessagesRead($fresh, $readerId);
                }
            });
        }

        return response()->json([
            'data' => MessageResource::collection($messages),
            'meta' => ['has_more' => $hasMore],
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
            'type' => ['nullable', 'string', Rule::in(['text', 'rich_text', 'gif'])],
            'body' => ['nullable', 'string', 'max:10000'],
            'payload' => ['nullable', 'array'],
            'reply_to_message_id' => ['nullable', 'integer'],
            'client_message_id' => ['nullable', 'uuid'],
        ]);

        $type = $data['type'] ?? 'text';
        $payload = $data['payload'] ?? null;
        $body = trim((string) ($data['body'] ?? ''));

        if ($type === 'rich_text') {
            $html = ChatHtmlSanitizer::sanitize($body);
            $plain = ChatHtmlSanitizer::toPlainText($html);
            if ($plain === '') {
                return response()->json(['message' => 'Message cannot be empty.'], 422);
            }
            if (mb_strlen($plain) > 2000) {
                return response()->json(['message' => 'Message is too long.'], 422);
            }
            $body = $html;
            $payload = ['html' => $html, 'plain' => $plain];
        } elseif ($type === 'gif') {
            $gif = is_array($payload) ? $payload : [];
            foreach (['id', 'url', 'preview_url', 'title'] as $key) {
                if (empty($gif[$key]) || ! is_string($gif[$key])) {
                    return response()->json(['message' => 'Invalid GIF payload.'], 422);
                }
            }
            if (! str_starts_with($gif['url'], 'https://') || ! str_starts_with($gif['preview_url'], 'https://')) {
                return response()->json(['message' => 'Invalid GIF URL.'], 422);
            }
            $payload = [
                'id' => $gif['id'],
                'title' => mb_substr($gif['title'], 0, 200),
                'url' => $gif['url'],
                'preview_url' => $gif['preview_url'],
                'width' => (int) ($gif['width'] ?? 0),
                'height' => (int) ($gif['height'] ?? 0),
                'provider' => 'giphy',
            ];
            $body = $payload['title'] !== '' ? $payload['title'] : 'GIF';
        } else {
            $type = 'text';
            if ($body === '') {
                return response()->json(['message' => 'Message cannot be empty.'], 422);
            }
            if (mb_strlen($body) > 2000) {
                return response()->json(['message' => 'Message is too long.'], 422);
            }
            $payload = null;
        }

        $userId = $request->user()->id;

        if (! empty($data['client_message_id'])) {
            $existing = $conversation->messages()
                ->where('client_message_id', $data['client_message_id'])
                ->where('user_id', $userId)
                ->with(['meetLink', 'reactions', 'replyTo'])
                ->first();

            if ($existing) {
                return response()->json([
                    'data' => new MessageResource($existing),
                ]);
            }
        }

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'client_message_id' => $data['client_message_id'] ?? null,
            'user_id' => $userId,
            'body' => $body,
            'payload' => $payload,
            'type' => $type,
            'reply_to_message_id' => $this->resolveReplyTo(
                $conversation,
                $data['reply_to_message_id'] ?? null,
                $userId,
            ),
        ]);

        $conversation->update(['last_message_at' => now()]);

        $message->load('replyTo');
        broadcast(new MessageSent($message, $recipientId));

        defer(function () use ($message): void {
            app(HeuristicContentModerationService::class)->scanMessage($message);
        });

        $notifyBody = match ($type) {
            'gif' => 'Sent a GIF',
            'rich_text' => ChatHtmlSanitizer::toPlainText($body),
            default => $body,
        };

        $this->notifications->sendToId(
            $recipientId,
            'message',
            'New message',
            $notifyBody,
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

        $data = $request->validate([
            'file' => [
                'required',
                'file',
                'mimes:jpeg,jpg,png,gif,webp,mp3,wav,ogg,webm,m4a,aac',
                'max:16384',
            ],
            'caption' => ['nullable', 'string', 'max:2000'],
            'client_message_id' => ['nullable', 'uuid'],
        ]);

        $userId = $request->user()->id;

        if (! empty($data['client_message_id'])) {
            $existing = $conversation->messages()
                ->where('client_message_id', $data['client_message_id'])
                ->where('user_id', $userId)
                ->with(['meetLink', 'reactions', 'replyTo'])
                ->first();

            if ($existing) {
                return response()->json([
                    'data' => new MessageResource($existing),
                ]);
            }
        }

        $file = $request->file('file');
        $isAudio = str_starts_with((string) $file->getClientMimeType(), 'audio/')
            || in_array(strtolower((string) $file->getClientOriginalExtension()), ['mp3', 'wav', 'ogg', 'webm', 'm4a', 'aac'], true);
        $type = $isAudio ? 'voice' : 'image';

        $path = $file->store("conversations/{$conversation->id}", 'public');

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'client_message_id' => $data['client_message_id'] ?? null,
            'user_id' => $userId,
            'body' => $request->input('caption') ?: '',
            'type' => $type,
            'attachment_path' => $path,
            'attachment_mime' => $file->getClientMimeType(),
            'attachment_name' => $file->getClientOriginalName(),
            'attachment_size' => $file->getSize(),
            'attachment_review_status' => $type === 'image' ? 'pending' : null,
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

    public function updateMessage(Request $request, int $id, int $messageId): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        if ($conversation->closed_at) {
            return response()->json(['message' => 'This conversation is closed.'], 422);
        }

        $data = $request->validate([
            'body' => ['required', 'string', 'max:10000'],
        ]);

        $message = $conversation->messages()->whereKey($messageId)->firstOrFail();

        if (! $message->isEditableBy($request->user()->id)) {
            return response()->json(['message' => 'This message can no longer be edited.'], 403);
        }

        if ($message->type === 'rich_text') {
            $html = ChatHtmlSanitizer::sanitize($data['body']);
            $plain = ChatHtmlSanitizer::toPlainText($html);
            if ($plain === '') {
                return response()->json(['message' => 'Message cannot be empty.'], 422);
            }
            $message->update([
                'body' => $html,
                'payload' => ['html' => $html, 'plain' => $plain],
                'edited_at' => now(),
            ]);
        } else {
            $message->update([
                'body' => $data['body'],
                'edited_at' => now(),
            ]);
        }

        broadcast(new MessageUpdated($message->fresh()));

        return response()->json([
            'data' => new MessageResource($message->fresh()->load(['reactions', 'replyTo', 'meetLink'])),
        ]);
    }

    public function deleteMessage(Request $request, int $id, int $messageId): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        if ($conversation->closed_at) {
            return response()->json(['message' => 'This conversation is closed.'], 422);
        }

        $message = $conversation->messages()->whereKey($messageId)->firstOrFail();

        if (! $message->isDeletableBy($request->user()->id)) {
            return response()->json(['message' => 'This message cannot be deleted.'], 403);
        }

        $message->update(['deleted_at' => now()]);

        broadcast(new MessageUpdated($message->fresh()));

        return response()->json([
            'data' => new MessageResource($message->fresh()->load(['reactions', 'replyTo', 'meetLink'])),
        ]);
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

            $actor = $request->user();
            if ($message->user_id !== $actor->id) {
                $name = $actor->first_name ?? $actor->name ?? 'Someone';
                $this->notifications->sendToId(
                    $message->user_id,
                    'reaction',
                    'New reaction',
                    "{$name} reacted {$data['emoji']} to your message",
                    "/messages/{$conversation->id}",
                    [
                        'conversation_id' => $conversation->id,
                        'message_id' => $message->id,
                        'emoji' => $data['emoji'],
                        'actor_id' => $actor->id,
                    ],
                );
            }
        }

        broadcast(new MessageReactionUpdated($message));

        return response()->json([
            'data' => new MessageResource($message->fresh()->load(['reactions', 'replyTo', 'meetLink'])),
        ]);
    }

    private function resolveReplyTo(Conversation $conversation, ?int $replyToId, int $userId): ?int
    {
        if (! $replyToId) {
            return null;
        }

        $target = $conversation->messages()->whereKey($replyToId)->first();

        if (! $target || $target->user_id === $userId) {
            return null;
        }

        return $replyToId;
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

        $dailyRooms = MeetLink::query()
            ->where('conversation_id', $conversation->id)
            ->where('provider', 'daily')
            ->active()
            ->get();

        if ($dailyRooms->isNotEmpty()) {
            MeetLink::query()
                ->whereKey($dailyRooms->modelKeys())
                ->update(['revoked_at' => now()]);

            foreach ($dailyRooms as $room) {
                if ($room->room_name) {
                    $this->daily->deleteRoom($room->room_name);
                }
            }
        }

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

    public function pin(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        ConversationPin::firstOrCreate([
            'user_id' => $request->user()->id,
            'conversation_id' => $conversation->id,
        ]);

        return response()->json(['message' => 'Conversation pinned.', 'is_pinned' => true]);
    }

    public function unpin(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        ConversationPin::query()
            ->where('user_id', $request->user()->id)
            ->where('conversation_id', $conversation->id)
            ->delete();

        return response()->json(['message' => 'Conversation unpinned.', 'is_pinned' => false]);
    }

    public function media(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $messages = $conversation->messages()
            ->with(['meetLink', 'reactions', 'replyTo'])
            ->whereIn('type', ['image', 'voice'])
            ->whereNotNull('attachment_path')
            ->orderByDesc('id')
            ->limit(60)
            ->get()
            ->reverse()
            ->values();

        return response()->json([
            'data' => MessageResource::collection($messages),
        ]);
    }

    public function suggestions(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);
        $userId = $request->user()->id;
        $otherId = $conversation->match->otherUserId($userId);
        $other = $conversation->match->user_one_id === $otherId
            ? $conversation->match->userOne
            : $conversation->match->userTwo;
        $name = $other->first_name ?? 'there';

        $lastMessage = $conversation->messages()
            ->whereNotIn('type', ['system', 'closure'])
            ->latest('id')
            ->first();

        if ($conversation->closed_at) {
            return response()->json(['data' => []]);
        }

        if (! $lastMessage || $lastMessage->user_id === $userId) {
            $data = [
                "Still thinking about what {$name} shared — what's on your mind?",
                'I would love to continue this conversation when you have a moment.',
                'Hope your week is going well!',
            ];
        } else {
            $snippet = mb_substr(trim($lastMessage->body), 0, 48);
            $data = [
                "That's really interesting — tell me more about that.",
                $snippet !== ''
                    ? "I hear you on \"{$snippet}\" — that resonates with me."
                    : "Thanks for sharing that, {$name}.",
                'What are you most excited about lately?',
            ];
        }

        return response()->json(['data' => array_values(array_unique($data))]);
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

        if ((bool) ($conversation->is_pinned ?? false)) {
            $priority += 10_000_000_000_000;
        }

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
