<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MatchResource;
use App\Models\MatchModel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MatchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $matches = MatchModel::query()
            ->where(fn ($q) => $q->where('user_one_id', $userId)->orWhere('user_two_id', $userId))
            ->with([
                'userOne.profile', 'userOne.introReel',
                'userTwo.profile', 'userTwo.introReel',
                'conversation',
            ])
            ->orderByDesc('matched_at')
            ->get();

        return response()->json([
            'data' => MatchResource::collection($matches),
        ]);
    }
}
