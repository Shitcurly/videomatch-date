<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ThemedEventOccurrenceResource;
use App\Http\Resources\ThemedEventResource;
use App\Models\ThemedEvent;
use App\Models\ThemedEventOccurrence;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ThemedEventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ThemedEvent::query()->where('is_active', true)->orderBy('title');

        if ($request->filled('category')) {
            $query->where('category', $request->string('category'));
        }

        if ($request->filled('day')) {
            $query->where('day_of_week', (int) $request->input('day'));
        }

        return response()->json([
            'data' => ThemedEventResource::collection($query->get()),
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $themedEvent = ThemedEvent::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        // Keep sessions visible until they actually finish (ends_at), so a
        // themed event that is already live still appears and can be reserved —
        // not just ones that haven't started yet.
        $occurrences = $themedEvent->occurrences()
            ->where('ends_at', '>', now())
            ->whereIn('status', ['scheduled', 'full'])
            ->orderBy('starts_at')
            ->limit(12)
            ->get();

        return response()->json([
            'data' => [
                'themed_event' => new ThemedEventResource($themedEvent),
                'occurrences' => ThemedEventOccurrenceResource::collection($occurrences),
            ],
        ]);
    }

    public function occurrences(string $slug): JsonResponse
    {
        $themedEvent = ThemedEvent::query()->where('slug', $slug)->where('is_active', true)->firstOrFail();

        $occurrences = $themedEvent->occurrences()
            ->where('ends_at', '>', now())
            ->orderBy('starts_at')
            ->get();

        return response()->json([
            'data' => ThemedEventOccurrenceResource::collection($occurrences),
        ]);
    }
}
