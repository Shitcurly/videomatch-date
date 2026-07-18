<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\SalonResource;
use App\Models\Salon;
use App\Models\SalonOccurrence;
use App\Services\AdminActionLogger;
use App\Services\SalonOccurrenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SalonAdminController extends Controller
{
    public function __construct(
        private SalonOccurrenceService $occurrences,
        private AdminActionLogger $audit,
    ) {}

    public function index(): JsonResponse
    {
        $salons = Salon::query()
            ->withCount([
                'occurrences as upcoming_occurrences' => fn ($q) => $q
                    ->where('starts_at', '>=', now())
                    ->where('status', '!=', 'cancelled'),
            ])
            ->orderByDesc('is_active')
            ->orderBy('title')
            ->get()
            ->map(fn (Salon $salon) => array_merge(
                (new SalonResource($salon))->resolve(),
                [
                    'upcoming_occurrences' => (int) $salon->upcoming_occurrences,
                    'next_occurrence_at' => $salon->occurrences()
                        ->where('starts_at', '>=', now())
                        ->where('status', '!=', 'cancelled')
                        ->orderBy('starts_at')
                        ->value('starts_at')?->toIso8601String(),
                ],
            ));

        return response()->json(['data' => $salons]);
    }

    public function show(int $id): JsonResponse
    {
        $salon = Salon::findOrFail($id);

        // Keep the 50 most recent sessions, then return earliest → latest for the table.
        $occurrenceRows = SalonOccurrence::query()
            ->where('salon_id', $salon->id)
            ->orderByDesc('starts_at')
            ->limit(50)
            ->get()
            ->sortBy(fn (SalonOccurrence $occurrence) => $occurrence->starts_at?->timestamp ?? 0)
            ->values()
            ->map(fn (SalonOccurrence $occurrence) => $this->occurrencePayload($occurrence, $salon));

        return response()->json([
            'data' => [
                'salon' => new SalonResource($salon),
                'occurrences' => $occurrenceRows,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:salons,slug'],
            'description' => ['nullable', 'string'],
            'category' => ['nullable', 'string', 'max:64'],
            'day_of_week' => ['required', 'integer', 'min:0', 'max:6'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'timezone' => ['required', 'string', 'max:64'],
            'price_cents' => ['required', 'integer', 'min:0'],
            'capacity' => ['required', 'integer', 'min:1', 'max:500'],
            'is_active' => ['boolean'],
        ]);

        $data['slug'] = $data['slug'] ?? Str::slug($data['title']);
        $data['start_time'] = $data['start_time'].':00';
        $data['end_time'] = $data['end_time'].':00';
        $data['is_active'] = $data['is_active'] ?? true;

        $salon = Salon::create($data);
        $created = $this->occurrences->generateForSalon($salon, 10);

        $this->audit->log($request, 'salon.created', 'salon', $salon->id, [
            'title' => $salon->title,
            'occurrences_generated' => $created,
        ]);

        return response()->json([
            'message' => "Salon created. Generated {$created} upcoming occurrences.",
            'data' => new SalonResource($salon),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $salon = Salon::findOrFail($id);

        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'slug' => ['sometimes', 'string', 'max:255', 'unique:salons,slug,'.$id],
            'description' => ['nullable', 'string'],
            'category' => ['nullable', 'string', 'max:64'],
            'day_of_week' => ['sometimes', 'integer', 'min:0', 'max:6'],
            'start_time' => ['sometimes', 'date_format:H:i'],
            'end_time' => ['sometimes', 'date_format:H:i'],
            'timezone' => ['sometimes', 'string', 'max:64'],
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

        $salon->update($data);

        $this->audit->log($request, 'salon.updated', 'salon', $salon->id, $data);

        return response()->json(['data' => new SalonResource($salon->fresh())]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $salon = Salon::findOrFail($id);
        $salonId = $salon->id;
        $title = $salon->title;

        if ($salon->image_path) {
            Storage::disk('public')->deleteDirectory('salons/'.$salonId);
        }

        $salon->delete();

        $this->audit->log($request, 'salon.deleted', 'salon', $salonId, [
            'title' => $title,
        ]);

        return response()->json(['message' => 'Salon deleted.']);
    }

    public function uploadImage(Request $request, int $id): JsonResponse
    {
        $salon = Salon::findOrFail($id);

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

        if ($salon->image_path) {
            Storage::disk('public')->delete($salon->image_path);
        }

        $path = $request->file('image')->store('salons/'.$salon->id, 'public');
        $salon->update(['image_path' => $path]);

        $this->audit->log($request, 'salon.image_updated', 'salon', $salon->id);

        return response()->json([
            'message' => 'Representative image updated.',
            'data' => new SalonResource($salon->fresh()),
        ]);
    }

    public function removeImage(Request $request, int $id): JsonResponse
    {
        $salon = Salon::findOrFail($id);

        if ($salon->image_path) {
            Storage::disk('public')->delete($salon->image_path);
            $salon->update(['image_path' => null]);
        }

        $this->audit->log($request, 'salon.image_removed', 'salon', $salon->id);

        return response()->json([
            'message' => 'Representative image removed.',
            'data' => new SalonResource($salon->fresh()),
        ]);
    }

    public function syncOccurrences(Request $request): JsonResponse
    {
        $count = $this->occurrences->syncAllActive(10);

        $this->audit->log($request, 'salon.occurrences_synced', 'salon', null, [
            'generated' => $count,
        ]);

        return response()->json([
            'message' => "Generated {$count} new occurrences.",
            'generated' => $count,
        ]);
    }

    public function syncSalonOccurrences(Request $request, int $id): JsonResponse
    {
        $salon = Salon::findOrFail($id);
        $count = $this->occurrences->generateForSalon($salon, 10);

        $this->audit->log($request, 'salon.occurrences_synced', 'salon', $salon->id, [
            'generated' => $count,
        ]);

        return response()->json([
            'message' => "Generated {$count} new occurrences for {$salon->title}.",
            'generated' => $count,
        ]);
    }

    public function updateOccurrence(Request $request, int $id): JsonResponse
    {
        $occurrence = SalonOccurrence::with('salon')->findOrFail($id);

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

        $this->audit->log($request, 'salon_occurrence.updated', 'salon_occurrence', $occurrence->id, $data);

        return response()->json([
            'data' => $this->occurrencePayload($occurrence->fresh(), $occurrence->salon),
        ]);
    }

    private function occurrencePayload(SalonOccurrence $occurrence, Salon $salon): array
    {
        return [
            'id' => $occurrence->id,
            'salon_id' => $occurrence->salon_id,
            'starts_at' => $occurrence->starts_at?->toIso8601String(),
            'ends_at' => $occurrence->ends_at?->toIso8601String(),
            'starts_at_label' => $occurrence->starts_at
                ?->timezone($salon->timezone)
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

    private function roomPhase(SalonOccurrence $occurrence): string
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
