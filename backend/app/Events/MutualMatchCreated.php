<?php

namespace App\Events;

use App\Models\MatchModel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MutualMatchCreated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public MatchModel $match,
        public int $userAId,
        public int $userBId,
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('user.'.$this->userAId),
            new PrivateChannel('user.'.$this->userBId),
        ];
    }

    public function broadcastAs(): string
    {
        return 'match.created';
    }

    public function broadcastWith(): array
    {
        $conversationId = $this->match->conversation?->id;

        return [
            'match_id' => $this->match->id,
            'conversation_id' => $conversationId,
            'source' => $this->match->source,
            'matched_at' => $this->match->matched_at->toIso8601String(),
            'message' => 'You have a mutual match — chat is now open.',
        ];
    }
}
