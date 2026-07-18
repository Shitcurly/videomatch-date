<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\SalonOccurrenceResource;
use App\Http\Resources\SalonResource;
use App\Models\Salon;
use App\Models\SalonOccurrence;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalonController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Salon::query()->where('is_active', true)->orderBy('title');

        if ($request->filled('category')) {
            $query->where('category', $request->string('category'));
        }

        if ($request->filled('day')) {
            $query->where('day_of_week', (int) $request->input('day'));
        }

        return response()->json([
            'data' => SalonResource::collection($query->get()),
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $salon = Salon::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        // Keep sessions visible until they actually finish (ends_at), so a
        // salon that is already live still appears and can be reserved — not
        // just ones that haven't started yet.
        $occurrences = $salon->occurrences()
            ->where('ends_at', '>', now())
            ->whereIn('status', ['scheduled', 'full'])
            ->orderBy('starts_at')
            ->limit(12)
            ->get();

        return response()->json([
            'data' => [
                'salon' => new SalonResource($salon),
                'occurrences' => SalonOccurrenceResource::collection($occurrences),
            ],
        ]);
    }

    public function occurrences(string $slug): JsonResponse
    {
        $salon = Salon::query()->where('slug', $slug)->where('is_active', true)->firstOrFail();

        $occurrences = $salon->occurrences()
            ->where('ends_at', '>', now())
            ->orderBy('starts_at')
            ->get();

        return response()->json([
            'data' => SalonOccurrenceResource::collection($occurrences),
        ]);
    }
}
