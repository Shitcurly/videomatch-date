<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActionLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAuditController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $resourceType = $request->query('resource_type');
        $resourceId = $request->query('resource_id');

        $logs = AdminActionLog::query()
            ->when(filled($resourceType), fn ($q) => $q->where('resource_type', $resourceType))
            ->when(filled($resourceId), fn ($q) => $q->where('resource_id', (int) $resourceId))
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn (AdminActionLog $log) => [
                'id' => $log->id,
                'actor_type' => $log->actor_type,
                'actor_id' => $log->actor_id,
                'actor_label' => $log->actor_label,
                'action' => $log->action,
                'resource_type' => $log->resource_type,
                'resource_id' => $log->resource_id,
                'metadata' => $log->metadata,
                'ip_address' => $log->ip_address,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $logs]);
    }
}
