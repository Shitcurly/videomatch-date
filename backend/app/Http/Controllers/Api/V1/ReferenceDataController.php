<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Country;
use App\Models\Ethnicity;
use App\Models\Timezone;
use Illuminate\Http\JsonResponse;

class ReferenceDataController extends Controller
{
    public function countries(): JsonResponse
    {
        return response()->json([
            'data' => Country::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'code', 'name']),
        ]);
    }

    public function ethnicities(): JsonResponse
    {
        return response()->json([
            'data' => Ethnicity::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'slug', 'name']),
        ]);
    }

    public function timezones(): JsonResponse
    {
        return response()->json([
            'data' => Timezone::query()
                ->where('is_active', true)
                ->orderBy('label')
                ->get(['id', 'iana', 'label', 'offset']),
        ]);
    }
}
