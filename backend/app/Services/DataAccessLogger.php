<?php

namespace App\Services;

use App\Models\AdminUser;
use App\Models\SafetyReport;
use Illuminate\Http\Request;

class DataAccessLogger
{
    public function log(
        Request $request,
        string $accessType,
        ?string $resourceType = null,
        ?int $resourceId = null,
        ?int $subjectUserId = null,
        ?array $metadata = null,
    ): void {
        $admin = $request->attributes->get('admin_user');

        \App\Models\DataAccessLog::create([
            'admin_user_id' => $admin instanceof AdminUser ? $admin->id : null,
            'access_type' => $accessType,
            'resource_type' => $resourceType,
            'resource_id' => $resourceId,
            'subject_user_id' => $subjectUserId,
            'metadata' => $metadata,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);
    }

    public function logMessageTranscript(Request $request, SafetyReport $report, int $messageCount): void
    {
        $this->log(
            $request,
            'message_transcript.view',
            'safety_report',
            $report->id,
            $report->reported_id,
            [
                'conversation_id' => $report->conversation_id,
                'message_count' => $messageCount,
            ],
        );
    }
}
