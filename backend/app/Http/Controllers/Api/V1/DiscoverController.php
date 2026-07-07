<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\DiscoverProfileResource;
use App\Models\User;
use App\Services\CuratedDiscoverService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DiscoverController extends Controller
{
    public function __construct(
        private CuratedDiscoverService $discover,
    ) {}

    public function today(Request $request): JsonResponse
    {
        $user = $request->user();
        $items = $this->discover->todayFor($user);

        return response()->json([
            'data' => DiscoverProfileResource::collectionWithReasons($items),
            'meta' => [
                'limit' => CuratedDiscoverService::DAILY_LIMIT,
                'remaining' => count($items),
            ],
        ]);
    }

    public function likes(Request $request): JsonResponse
    {
        $items = $this->discover->admirersFor($request->user());

        return response()->json([
            'data' => DiscoverProfileResource::collectionWithReasons($items),
            'meta' => ['count' => count($items)],
        ]);
    }

    public function action(Request $request, int $targetId): JsonResponse
    {
        $request->validate([
            'action' => ['required', 'in:curious,not_now'],
        ]);

        $actor = $request->user();
        $target = User::findOrFail($targetId);

        if ($actor->id === $target->id) {
            return response()->json(['message' => 'Invalid target.'], 422);
        }

        $result = $this->discover->recordSignal($actor, $target, $request->string('action'));

        return response()->json([
            'message' => $result ? 'It is a match!' : 'Saved.',
            'match' => $result,
        ]);
    }
}
