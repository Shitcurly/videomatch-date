<?php

namespace App\Services;

use App\Models\AdminActionLog;
use App\Models\AdminUser;
use Illuminate\Http\Request;

class AdminActionLogger
{
    public function log(
        Request $request,
        string $action,
        ?string $resourceType = null,
        ?int $resourceId = null,
        ?array $metadata = null,
    ): void {
        $actor = $this->resolveActor($request);

        AdminActionLog::create([
            'actor_type' => $actor['type'],
            'actor_id' => $actor['id'],
            'actor_label' => $actor['label'],
            'action' => $action,
            'resource_type' => $resourceType,
            'resource_id' => $resourceId,
            'metadata' => $metadata,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);
    }

    /** @return array{type: string, id: ?int, label: ?string} */
    private function resolveActor(Request $request): array
    {
        $admin = $request->attributes->get('admin_user');
        if ($admin instanceof AdminUser) {
            return [
                'type' => 'admin_user',
                'id' => $admin->id,
                'label' => $admin->email,
            ];
        }

        if ($request->attributes->get('admin_api_key')) {
            return [
                'type' => 'api_key',
                'id' => null,
                'label' => 'api_key',
            ];
        }

        return [
            'type' => 'unknown',
            'id' => null,
            'label' => null,
        ];
    }
}
