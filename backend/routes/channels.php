<?php

use App\Models\Booking;
use App\Models\Conversation;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('user.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// App-wide presence — any authenticated user joins when the app is open.
// Used for online indicators on Matches and in chat headers.
Broadcast::channel('app.online', function ($user) {
    return ['id' => $user->id, 'name' => $user->first_name ?? $user->name];
});

Broadcast::channel('conversation.{conversationId}', function ($user, $conversationId) {
    $conversation = Conversation::find($conversationId);
    if (! $conversation) {
        return false;
    }

    $match = $conversation->match;
    if (! $match) {
        return false;
    }

    $userId = (int) $user->id;

    return $match->user_one_id === $userId || $match->user_two_id === $userId;
});

// Presence channel for a single conversation — used for online status.
// Distinct name from the private `conversation.{id}` channel to avoid the
// boolean-vs-array return-type conflict between private and presence channels.
Broadcast::channel('online.{conversationId}', function ($user, $conversationId) {
    $conversation = Conversation::find($conversationId);
    if (! $conversation) {
        return false;
    }

    $match = $conversation->match;
    if (! $match || ($match->user_one_id !== $user->id && $match->user_two_id !== $user->id)) {
        return false;
    }

    return ['id' => $user->id, 'name' => $user->first_name ?? $user->name];
});

Broadcast::channel('themed-event-room.{occurrenceId}', function ($user, $occurrenceId) {
    return Booking::query()
        ->where('user_id', $user->id)
        ->where('themed_event_occurrence_id', $occurrenceId)
        ->where('status', 'paid')
        ->exists();
});
