<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\SalonRoomUpdated;
use App\Http\Controllers\Controller;
use App\Http\Resources\SalonRoomParticipantResource;
use App\Models\Booking;
use App\Models\SalonOccurrence;
use App\Models\SalonRoomInterest;
use App\Models\User;
use App\Services\DailyVideoService;
use App\Services\InAppNotificationService;
use App\Services\MatchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalonRoomController extends Controller
{
    public function __construct(
        private MatchService $matches,
        private DailyVideoService $daily,
        private InAppNotificationService $notifications,
    ) {}

    public function show(Request $request, int $occurrenceId): JsonResponse
    {
        $user = $request->user();
        $occurrence = SalonOccurrence::with('salon')->findOrFail($occurrenceId);

        if (! $this->hasPaidBooking($user->id, $occurrenceId)) {
            return response()->json(['message' => 'Reserve this salon to enter the room.'], 403);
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
        $occurrence = SalonOccurrence::with('salon')->findOrFail($occurrenceId);

        if (! $this->hasPaidBooking($user->id, $occurrenceId)) {
            return response()->json(['message' => 'Not authorized.'], 403);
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

        SalonRoomInterest::updateOrCreate(
            [
                'salon_occurrence_id' => $occurrenceId,
                'actor_id' => $user->id,
                'target_id' => $targetId,
            ],
            []
        );

        $mutual = SalonRoomInterest::where('salon_occurrence_id', $occurrenceId)
            ->where('actor_id', $targetId)
            ->where('target_id', $user->id)
            ->exists();

        $matchPayload = null;
        if ($mutual) {
            $match = $this->matches->createMatch($user->id, $targetId, 'salon');
            $matchPayload = [
                'match_id' => $match->id,
                'conversation_id' => $match->conversation?->id,
            ];
        }

        $occurrence = SalonOccurrence::with('salon')->findOrFail($occurrenceId);
        $actorName = $user->first_name ?? $user->name ?? 'Someone';

        broadcast(new SalonRoomUpdated($occurrenceId, [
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
                "{$actorName} is interested in you in {$occurrence->salon->title}.",
                "/salon-room/{$occurrenceId}",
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
            ->where('salon_occurrence_id', $occurrenceId)
            ->where('status', 'paid')
            ->exists();
    }

    private function roomPayload(User $user, SalonOccurrence $occurrence, string $status): array
    {
        $occurrenceId = $occurrence->id;

        $attendeeIds = Booking::query()
            ->where('salon_occurrence_id', $occurrenceId)
            ->where('status', 'paid')
            ->pluck('user_id');

        // Preload the viewer's interest edges once (both directions) so the
        // per-participant lookups below are in-memory O(1) instead of two DB
        // queries per attendee.
        $myInterestTargets = SalonRoomInterest::query()
            ->where('salon_occurrence_id', $occurrenceId)
            ->where('actor_id', $user->id)
            ->pluck('target_id');
        $interestedInMeActors = SalonRoomInterest::query()
            ->where('salon_occurrence_id', $occurrenceId)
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

                return (new SalonRoomParticipantResource($p, ['In your salon'], [
                    'you_interested' => $interested,
                    'interested_in_you' => $interestedInMe,
                    'mutual' => $interested && $interestedInMe,
                ]))->resolve();
            });

        return [
            'occurrence' => [
                'id' => $occurrence->id,
                'starts_at_label' => $occurrence->starts_at
                    ->timezone($occurrence->salon->timezone)
                    ->format('l, M j · g:i A'),
                'meeting_url' => $occurrence->meeting_url,
                'video_provider' => $occurrence->video_provider,
                'video_room_name' => $occurrence->video_room_name,
                'status' => $status,
            ],
            'salon' => [
                'title' => $occurrence->salon->title,
                'slug' => $occurrence->salon->slug,
            ],
            'participants' => $participants,
            'your_interests' => $myInterestTargets->values(),
            'video_available' => $this->daily->isConfigured() || ! empty($occurrence->meeting_url),
        ];
    }

    private function roomStatus(SalonOccurrence $occurrence): string
    {
        $now = now();
        if ($now->lt($occurrence->starts_at->copy()->subMinutes(15))) {
            return 'lobby';
        }
        if ($now->between($occurrence->starts_at, $occurrence->ends_at)) {
            return 'live';
        }

        return 'ended';
    }
}
