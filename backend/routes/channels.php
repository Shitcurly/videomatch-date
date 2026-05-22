<?php

use App\Models\Booking;
use App\Models\Conversation;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('user.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('conversation.{conversationId}', function ($user, $conversationId) {
    $conversation = Conversation::find($conversationId);
    if (! $conversation) {
        return false;
    }

    $match = $conversation->match;
    return $match && ($match->user_one_id === $user->id || $match->user_two_id === $user->id);
});

Broadcast::channel('salon-room.{occurrenceId}', function ($user, $occurrenceId) {
    return Booking::query()
        ->where('user_id', $user->id)
        ->where('salon_occurrence_id', $occurrenceId)
        ->where('status', 'paid')
        ->exists();
});
