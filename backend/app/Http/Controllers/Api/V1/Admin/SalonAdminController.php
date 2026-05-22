<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\SalonResource;
use App\Models\Salon;
use App\Services\SalonOccurrenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SalonAdminController extends Controller
{
    public function __construct(
        private SalonOccurrenceService $occurrences,
    ) {}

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

        $salon = Salon::create($data);
        $this->occurrences->generateForSalon($salon, 10);

        return response()->json([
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

        return response()->json(['data' => new SalonResource($salon->fresh())]);
    }

    public function destroy(int $id): JsonResponse
    {
        $salon = Salon::findOrFail($id);
        $salon->update(['is_active' => false]);

        return response()->json(['message' => 'Salon deactivated.']);
    }

    public function syncOccurrences(): JsonResponse
    {
        $count = $this->occurrences->syncAllActive(10);

        return response()->json([
            'message' => "Generated {$count} new occurrences.",
        ]);
    }
}
