<?php

namespace App\Services;

use App\Events\MutualMatchCreated;
use App\Models\Conversation;
use App\Models\MatchModel;
use App\Models\Message;
use App\Models\User;

class MatchService
{
    public function __construct(
        private InAppNotificationService $notifications,
    ) {}

    public function createMatch(int $userA, int $userB, string $source = 'discover'): MatchModel
    {
        [$one, $two] = MatchModel::pairIds($userA, $userB);

        $match = MatchModel::firstOrCreate(
            ['user_one_id' => $one, 'user_two_id' => $two],
            ['source' => $source, 'matched_at' => now()]
        );

        $isNewMatch = $match->wasRecentlyCreated;

        if (! $match->conversation) {
            Conversation::create(['match_id' => $match->id]);
            $this->seedConversationStarters($match, $userA, $userB);
        }

        $match->load('conversation');

        if ($isNewMatch) {
            broadcast(new MutualMatchCreated($match, $userA, $userB));

            $conversationId = $match->conversation?->id;
            $href = $conversationId ? "/messages/{$conversationId}" : '/messages';
            $message = 'You have a mutual match — chat is now open.';

            $this->notifications->sendToId($userA, 'match', 'Mutual match', $message, $href, [
                'conversation_id' => $conversationId,
                'match_id' => $match->id,
            ]);
            $this->notifications->sendToId($userB, 'match', 'Mutual match', $message, $href, [
                'conversation_id' => $conversationId,
                'match_id' => $match->id,
            ]);
        }

        return $match;
    }

    private function seedConversationStarters(MatchModel $match, int $userA, int $userB): void
    {
        $conversation = $match->conversation;
        if (! $conversation) {
            return;
        }

        Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $userA,
            'body' => 'You both expressed interest — say hello when you are ready.',
            'type' => 'system',
        ]);

        $conversation->update(['last_message_at' => now()]);
    }

    public function hasMatch(int $userA, int $userB): bool
    {
        [$one, $two] = MatchModel::pairIds($userA, $userB);

        return MatchModel::where('user_one_id', $one)->where('user_two_id', $two)->exists();
    }
}
