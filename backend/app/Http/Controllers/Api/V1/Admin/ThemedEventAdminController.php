<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ThemedEventResource;
use App\Models\ThemedEvent;
use App\Models\ThemedEventOccurrence;
use App\Services\AdminActionLogger;
use App\Services\ThemedEventOccurrenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ThemedEventAdminController extends Controller
{
    public function __construct(
        private ThemedEventOccurrenceService $occurrences,
        private AdminActionLogger $audit,
    ) {}

    public function index(): JsonResponse
    {
        $themedEvents = ThemedEvent::query()
            ->withCount([
                'occurrences as upcoming_occurrences' => fn ($q) => $q
                    ->where('starts_at', '>=', now())
                    ->where('status', '!=', 'cancelled'),
            ])
            ->orderByDesc('is_active')
            ->orderBy('title')
            ->get()
            ->map(fn (ThemedEvent $themedEvent) => array_merge(
                (new ThemedEventResource($themedEvent))->resolve(),
                [
                    'upcoming_occurrences' => (int) $themedEvent->upcoming_occurrences,
                    'next_occurrence_at' => $themedEvent->occurrences()
                        ->where('starts_at', '>=', now())
                        ->where('status', '!=', 'cancelled')
                        ->orderBy('starts_at')
                        ->value('starts_at')?->toIso8601String(),
                ],
            ));

        return response()->json(['data' => $themedEvents]);
    }

    public function show(int $id): JsonResponse
    {
        $themedEvent = ThemedEvent::findOrFail($id);

        // Keep the 50 most recent sessions, then return earliest → latest for the table.
        $occurrenceRows = ThemedEventOccurrence::query()
            ->where('themed_event_id', $themedEvent->id)
            ->orderByDesc('starts_at')
            ->limit(50)
            ->get()
            ->sortBy(fn (ThemedEventOccurrence $occurrence) => $occurrence->starts_at?->timestamp ?? 0)
            ->values()
            ->map(fn (ThemedEventOccurrence $occurrence) => $this->occurrencePayload($occurrence, $themedEvent));

        return response()->json([
            'data' => [
                'themed_event' => new ThemedEventResource($themedEvent),
                'occurrences' => $occurrenceRows,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:themed_events,slug'],
            'description' => ['nullable', 'string'],
            'category' => ['nullable', 'string', 'max:64'],
            'day_of_week' => ['required', 'integer', 'min:0', 'max:6'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'timezone' => ['required', 'string', 'max:64'],
            'state' => ['nullable', 'string', 'max:64'],
            'city' => ['nullable', 'string', 'max:128'],
            'postal_code' => ['nullable', 'string', 'max:32'],
            'price_cents' => ['required', 'integer', 'min:0'],
            'capacity' => ['required', 'integer', 'min:1', 'max:500'],
            'is_active' => ['boolean'],
        ]);

        $data['slug'] = $data['slug'] ?? Str::slug($data['title']);
        $data['start_time'] = $data['start_time'].':00';
        $data['end_time'] = $data['end_time'].':00';
        $data['is_active'] = $data['is_active'] ?? true;
        $data['state'] = isset($data['state']) ? strtoupper(trim((string) $data['state'])) ?: null : null;
        $data['city'] = isset($data['city']) ? trim((string) $data['city']) ?: null : null;
        $data['postal_code'] = isset($data['postal_code']) ? trim((string) $data['postal_code']) ?: null : null;

        $themedEvent = ThemedEvent::create($data);
        $created = $this->occurrences->generateForThemedEvent($themedEvent, 10);

        $this->audit->log($request, 'themed_event.created', 'themed_event', $themedEvent->id, [
            'title' => $themedEvent->title,
            'occurrences_generated' => $created,
        ]);

        return response()->json([
            'message' => "Themed event created. Generated {$created} upcoming occurrences.",
            'data' => new ThemedEventResource($themedEvent),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $themedEvent = ThemedEvent::findOrFail($id);

        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'slug' => ['sometimes', 'string', 'max:255', 'unique:themed_events,slug,'.$id],
            'description' => ['nullable', 'string'],
            'category' => ['nullable', 'string', 'max:64'],
            'day_of_week' => ['sometimes', 'integer', 'min:0', 'max:6'],
            'start_time' => ['sometimes', 'date_format:H:i'],
            'end_time' => ['sometimes', 'date_format:H:i'],
            'timezone' => ['sometimes', 'string', 'max:64'],
            'state' => ['nullable', 'string', 'max:64'],
            'city' => ['nullable', 'string', 'max:128'],
            'postal_code' => ['nullable', 'string', 'max:32'],
            'price_cents' => ['sometimes', 'integer', 'min:0'],
            'capacity' => ['sometimes', 'integer', 'min:1', 'max:500'],
            'is_active' => ['boolean'],
        ]);

        if (isset($data['start_time'])) {
            $data['start_time'] = strlen($data['start_time']) === 5
                ? $data['start_time'].':00'
                : $data['start_time'];
        }
        if (isset($data['end_time'])) {
            $data['end_time'] = strlen($data['end_time']) === 5
                ? $data['end_time'].':00'
                : $data['end_time'];
        }
        if (array_key_exists('state', $data)) {
            $data['state'] = $data['state'] !== null && $data['state'] !== ''
                ? strtoupper(trim((string) $data['state']))
                : null;
        }
        if (array_key_exists('city', $data)) {
            $data['city'] = $data['city'] !== null && trim((string) $data['city']) !== ''
                ? trim((string) $data['city'])
                : null;
        }
        if (array_key_exists('postal_code', $data)) {
            $data['postal_code'] = $data['postal_code'] !== null && trim((string) $data['postal_code']) !== ''
                ? trim((string) $data['postal_code'])
                : null;
        }

        $themedEvent->update($data);

        $this->audit->log($request, 'themed_event.updated', 'themed_event', $themedEvent->id, $data);

        return response()->json(['data' => new ThemedEventResource($themedEvent->fresh())]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $themedEvent = ThemedEvent::findOrFail($id);
        $themedEventId = $themedEvent->id;
        $title = $themedEvent->title;

        if ($themedEvent->image_path) {
            Storage::disk('public')->deleteDirectory('themed-events/'.$themedEventId);
        }

        $themedEvent->delete();

        $this->audit->log($request, 'themed_event.deleted', 'themed_event', $themedEventId, [
            'title' => $title,
        ]);

        return response()->json(['message' => 'Themed event deleted.']);
    }

    public function uploadImage(Request $request, int $id): JsonResponse
    {
        $themedEvent = ThemedEvent::findOrFail($id);

        $request->validate([
            'image' => [
                'required',
                'image',
                'mimes:jpeg,jpg,png,webp',
                'max:5120',
            ],
        ], [
            'image.required' => 'Choose an image to upload.',
            'image.image' => 'The file must be an image.',
            'image.mimes' => 'Use a JPEG, PNG, or WebP image.',
            'image.max' => 'The image must be 5 MB or smaller.',
        ]);

        if ($themedEvent->image_path) {
            Storage::disk('public')->delete($themedEvent->image_path);
        }

        $path = $request->file('image')->store('themed-events/'.$themedEvent->id, 'public');
        $themedEvent->update(['image_path' => $path]);

        $this->audit->log($request, 'themed_event.image_updated', 'themed_event', $themedEvent->id);

        return response()->json([
            'message' => 'Representative image updated.',
            'data' => new ThemedEventResource($themedEvent->fresh()),
        ]);
    }

    public function removeImage(Request $request, int $id): JsonResponse
    {
        $themedEvent = ThemedEvent::findOrFail($id);

        if ($themedEvent->image_path) {
            Storage::disk('public')->delete($themedEvent->image_path);
            $themedEvent->update(['image_path' => null]);
        }

        $this->audit->log($request, 'themed_event.image_removed', 'themed_event', $themedEvent->id);

        return response()->json([
            'message' => 'Representative image removed.',
            'data' => new ThemedEventResource($themedEvent->fresh()),
        ]);
    }

    public function syncOccurrences(Request $request): JsonResponse
    {
        $count = $this->occurrences->syncAllActive(10);

        $this->audit->log($request, 'themed_event.occurrences_synced', 'themed_event', null, [
            'generated' => $count,
        ]);

        return response()->json([
            'message' => "Generated {$count} new occurrences.",
            'generated' => $count,
        ]);
    }

    public function syncThemedEventOccurrences(Request $request, int $id): JsonResponse
    {
        $themedEvent = ThemedEvent::findOrFail($id);
        $count = $this->occurrences->generateForThemedEvent($themedEvent, 10);

        $this->audit->log($request, 'themed_event.occurrences_synced', 'themed_event', $themedEvent->id, [
            'generated' => $count,
        ]);

        return response()->json([
            'message' => "Generated {$count} new occurrences for {$themedEvent->title}.",
            'generated' => $count,
        ]);
    }

    public function updateOccurrence(Request $request, int $id): JsonResponse
    {
        $occurrence = ThemedEventOccurrence::with('themedEvent')->findOrFail($id);

        $data = $request->validate([
            'status' => ['sometimes', Rule::in(['scheduled', 'full', 'cancelled'])],
            'seats_total' => ['sometimes', 'integer', 'min:1', 'max:500'],
            'meeting_url' => ['nullable', 'string', 'max:500'],
            'video_provider' => ['nullable', 'string', 'max:20'],
            'video_room_name' => ['nullable', 'string', 'max:255'],
        ]);

        if (isset($data['seats_total']) && $data['seats_total'] < $occurrence->seats_booked) {
            return response()->json([
                'message' => 'Seats total cannot be less than seats already booked.',
            ], 422);
        }

        $occurrence->update($data);

        $this->audit->log($request, 'themed_event_occurrence.updated', 'themed_event_occurrence', $occurrence->id, $data);

        return response()->json([
            'data' => $this->occurrencePayload($occurrence->fresh(), $occurrence->themedEvent),
        ]);
    }

    private function occurrencePayload(ThemedEventOccurrence $occurrence, ThemedEvent $themedEvent): array
    {
        return [
            'id' => $occurrence->id,
            'themed_event_id' => $occurrence->themed_event_id,
            'starts_at' => $occurrence->starts_at?->toIso8601String(),
            'ends_at' => $occurrence->ends_at?->toIso8601String(),
            'starts_at_label' => $occurrence->starts_at
                ?->timezone($themedEvent->timezone)
                ->format('D, M j · g:i A'),
            'seats_total' => $occurrence->seats_total,
            'seats_booked' => $occurrence->seats_booked,
            'seats_available' => $occurrence->seatsAvailable(),
            'status' => $occurrence->status,
            'room_phase' => $this->roomPhase($occurrence),
            'meeting_url' => $occurrence->meeting_url,
            'video_provider' => $occurrence->video_provider,
            'video_room_name' => $occurrence->video_room_name,
        ];
    }

    private function roomPhase(ThemedEventOccurrence $occurrence): string
    {
        return $occurrence->roomPhase();
    }
}
