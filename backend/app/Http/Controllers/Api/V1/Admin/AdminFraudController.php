<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\UserFraudGraphService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminFraudController extends Controller
{
    public function __construct(private UserFraudGraphService $fraud) {}

    public function clusters(Request $request): JsonResponse
    {
        $minUsers = max(2, (int) $request->query('min_users', 2));

        return response()->json([
            'data' => $this->fraud->ipClusters($minUsers),
        ]);
    }

    public function userLinks(int $userId): JsonResponse
    {
        $user = User::findOrFail($userId);

        return response()->json([
            'data' => $this->fraud->linkedAccountsFor($user),
        ]);
    }
}
