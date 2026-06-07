<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\MessageSent;
use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $conversations = Conversation::query()
            ->whereHas('match', fn ($q) => $q->where('user_one_id', $userId)->orWhere('user_two_id', $userId))
            ->with(['match.userOne.profile', 'match.userTwo.profile'])
            ->orderByDesc('last_message_at')
            ->get();

        return response()->json([
            'data' => ConversationResource::collection($conversations),
        ]);
    }

    public function messages(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $messages = $conversation->messages()
            ->with('meetLink')
            ->orderBy('created_at')
            ->get();

        $conversation->messages()
            ->where('user_id', '!=', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'data' => MessageResource::collection($messages),
        ]);
    }

    public function send(Request $request, int $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        if ($conversation->closed_at) {
            return response()->json(['message' => 'This conversation is closed.'], 422);
        }

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $request->user()->id,
            'body' => $data['body'],
            'type' => 'text',
        ]);

        $conversation->update(['last_message_at' => now()]);

        $recipientId = $conversation->match->otherUserId($request->user()->id);
        broadcast(new MessageSent($message, $recipientId));

        return response()->json([
            'data' => new MessageResource($message),
        ], 201);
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

    private function authorizeConversation(Request $request, int $id): Conversation
    {
        $userId = $request->user()->id;

        return Conversation::query()
            ->whereHas('match', fn ($q) => $q->where('user_one_id', $userId)->orWhere('user_two_id', $userId))
            ->with(['match.userOne', 'match.userTwo'])
            ->findOrFail($id);
    }
}
