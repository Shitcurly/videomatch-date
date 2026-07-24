<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\ThemedEventRoomUpdated;
use App\Http\Controllers\Controller;
use App\Http\Resources\ThemedEventRoomParticipantResource;
use App\Models\Booking;
use App\Models\ThemedEventOccurrence;
use App\Models\ThemedEventRoomInterest;
use App\Models\User;
use App\Services\DailyVideoService;
use App\Services\InAppNotificationService;
use App\Services\MatchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ThemedEventRoomController extends Controller
{
    public function __construct(
        private MatchService $matches,
        private DailyVideoService $daily,
        private InAppNotificationService $notifications,
    ) {}

    public function show(Request $request, int $occurrenceId): JsonResponse
    {
        $user = $request->user();
        $occurrence = ThemedEventOccurrence::with('themedEvent')->findOrFail($occurrenceId);

        if (! $this->hasPaidBooking($user->id, $occurrenceId)) {
            return response()->json(['message' => 'Reserve this themed event to enter the room.'], 403);
        }

        $status = $this->roomStatus($occurrence);
        if (in_array($status, ['lobby', 'live'], true)) {
            $this->daily->ensureRoomForOccurrence($occurrence->fresh());
        }

        return response()->json(['data' => $this->roomPayload($user, $occurrence->fresh(), $status)]);
    }

    public function videoSession(Request $request, int $occurrenceId): JsonResponse
    {
        $user = $request->user();
        $occurrence = ThemedEventOccurrence::with('themedEvent')->findOrFail($occurrenceId);

        if (! $this->hasPaidBooking($user->id, $occurrenceId)) {
            return response()->json(['message' => 'Not authorized.'], 403);
        }

        $joinOpensAt = $occurrence->starts_at->copy()->subSeconds(10);
        if (now()->lt($joinOpensAt)) {
            return response()->json([
                'message' => 'Video access opens 10 seconds before the event starts.',
                'join_opens_at' => $joinOpensAt->toIso8601String(),
            ], 422);
        }

        if (now()->gte($occurrence->ends_at) || $occurrence->status === 'cancelled') {
            return response()->json([
                'message' => 'This event is no longer available to join.',
            ], 422);
        }

        $room = $this->daily->ensureRoomForOccurrence($occurrence);

        if (! $room) {
            return response()->json([
                'data' => null,
                'message' => 'Video not configured. Add DAILY_API_KEY or set meeting_url on occurrence.',
            ]);
        }

        $token = null;
        if ($room['provider'] === 'daily' && $room['room_name']) {
            $token = $this->daily->createMeetingToken(
                $room['room_name'],
                $user->id,
                $user->first_name ?? $user->name
            );
        }

        return response()->json([
            'data' => [
                'provider' => $room['provider'],
                'room_url' => $room['url'],
                'token' => $token,
            ],
        ]);
    }

    public function expressInterest(Request $request, int $occurrenceId): JsonResponse
    {
        $user = $request->user();
        $request->validate(['target_id' => ['required', 'integer', 'exists:users,id']]);
        $targetId = $request->integer('target_id');

        if (! $this->hasPaidBooking($user->id, $occurrenceId)) {
            return response()->json(['message' => 'Not authorized for this room.'], 403);
        }

        ThemedEventRoomInterest::updateOrCreate(
            [
                'themed_event_occurrence_id' => $occurrenceId,
                'actor_id' => $user->id,
                'target_id' => $targetId,
            ],
            []
        );

        $mutual = ThemedEventRoomInterest::where('themed_event_occurrence_id', $occurrenceId)
            ->where('actor_id', $targetId)
            ->where('target_id', $user->id)
            ->exists();

        $matchPayload = null;
        if ($mutual) {
            $match = $this->matches->createMatch($user->id, $targetId, 'themed_event');
            $matchPayload = [
                'match_id' => $match->id,
                'conversation_id' => $match->conversation?->id,
            ];
        }

        $occurrence = ThemedEventOccurrence::with('themedEvent')->findOrFail($occurrenceId);
        $actorName = $user->first_name ?? $user->name ?? 'Someone';

        broadcast(new ThemedEventRoomUpdated($occurrenceId, [
            'actor_id' => $user->id,
            'target_id' => $targetId,
            'mutual' => $mutual,
            'actor_name' => $actorName,
        ]));

        if (! $mutual) {
            $this->notifications->sendToId(
                $targetId,
                'interest',
                'Someone is interested',
                "{$actorName} is interested in you in {$occurrence->themedEvent->title}.",
                "/themed-event-room/{$occurrenceId}",
                [
                    'occurrence_id' => $occurrenceId,
                    'actor_id' => $user->id,
                    'actor_name' => $actorName,
                ],
            );
        }

        return response()->json([
            'message' => $mutual ? 'Mutual interest — match created!' : 'Interest noted.',
            'mutual' => $mutual,
            'match' => $matchPayload,
        ]);
    }

    private function hasPaidBooking(int $userId, int $occurrenceId): bool
    {
        return Booking::query()
            ->where('user_id', $userId)
            ->where('themed_event_occurrence_id', $occurrenceId)
            ->where('status', 'paid')
            ->exists();
    }

    private function roomPayload(User $user, ThemedEventOccurrence $occurrence, string $status): array
    {
        $occurrenceId = $occurrence->id;

        $attendeeIds = Booking::query()
            ->where('themed_event_occurrence_id', $occurrenceId)
            ->where('status', 'paid')
            ->pluck('user_id');

        // Preload the viewer's interest edges once (both directions) so the
        // per-participant lookups below are in-memory O(1) instead of two DB
        // queries per attendee.
        $myInterestTargets = ThemedEventRoomInterest::query()
            ->where('themed_event_occurrence_id', $occurrenceId)
            ->where('actor_id', $user->id)
            ->pluck('target_id');
        $interestedInMeActors = ThemedEventRoomInterest::query()
            ->where('themed_event_occurrence_id', $occurrenceId)
            ->where('target_id', $user->id)
            ->pluck('actor_id');

        $myTargetSet = array_flip($myInterestTargets->all());
        $inMeSet = array_flip($interestedInMeActors->all());

        $participants = User::query()
            ->whereIn('id', $attendeeIds)
            ->where('id', '!=', $user->id)
            ->with(['profile', 'introReel', 'photos'])
            ->get()
            ->map(function (User $p) use ($myTargetSet, $inMeSet) {
                $interested = isset($myTargetSet[$p->id]);
                $interestedInMe = isset($inMeSet[$p->id]);

                return (new ThemedEventRoomParticipantResource($p, ['In your themed event'], [
                    'you_interested' => $interested,
                    'interested_in_you' => $interestedInMe,
                    'mutual' => $interested && $interestedInMe,
                ]))->resolve();
            });

        return [
            'occurrence' => [
                'id' => $occurrence->id,
                'starts_at' => $occurrence->starts_at->toIso8601String(),
                'ends_at' => $occurrence->ends_at->toIso8601String(),
                'starts_at_label' => $occurrence->starts_at
                    ->timezone($occurrence->themedEvent->timezone)
                    ->format('l, M j · g:i A'),
                'meeting_url' => $occurrence->meeting_url,
                'video_provider' => $occurrence->video_provider,
                'video_room_name' => $occurrence->video_room_name,
                'status' => $status,
            ],
            'themed_event' => [
                'title' => $occurrence->themedEvent->title,
                'slug' => $occurrence->themedEvent->slug,
                'image_url' => $occurrence->themedEvent->image_path
                    ? Storage::disk('public')->url($occurrence->themedEvent->image_path)
                    : null,
            ],
            'participants' => $participants,
            'your_interests' => $myInterestTargets->values(),
            'video_available' => $this->daily->isConfigured() || ! empty($occurrence->meeting_url),
        ];
    }

    private function roomStatus(ThemedEventOccurrence $occurrence): string
    {
        return $occurrence->roomPhase();
    }
}
