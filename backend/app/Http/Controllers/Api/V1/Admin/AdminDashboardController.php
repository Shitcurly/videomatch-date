<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AccountAppeal;
use App\Models\AdminActionLog;
use App\Models\AiModerationFlag;
use App\Models\DailyKpiSnapshot;
use App\Models\IntroReel;
use App\Models\Message;
use App\Models\ModerationCase;
use App\Models\SafetyReport;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\UserPhoto;
use App\Models\UserProfile;
use Illuminate\Http\JsonResponse;

class AdminDashboardController extends Controller
{
    public function overview(): JsonResponse
    {
        $openReports = SafetyReport::query()->where('status', 'open')->count();
        $openAppeals = AccountAppeal::query()->where('status', 'open')->count();
        $pendingMedia = UserProfile::query()->where('avatar_review_status', 'pending')->whereNotNull('avatar_path')->count()
            + UserPhoto::query()->where('review_status', 'pending')->where('is_primary', false)->count()
            + IntroReel::query()->where('moderation_status', 'pending')->count()
            + Message::query()->where('attachment_review_status', 'pending')->count();
        $reportsToday = SafetyReport::query()->whereDate('created_at', today())->count();
        $newUsersToday = User::query()->whereDate('created_at', today())->count();
        $suspendedUsers = User::query()->where('status', 'suspended')->count();
        $bannedUsers = User::query()->where('status', 'banned')->count();
        $shadowbannedUsers = User::query()->where('status', 'shadowbanned')->count();

        $slaBreaches = ModerationCase::query()
            ->whereIn('status', ['open', 'in_review', 'escalated'])
            ->where('sla_due_at', '<', now())
            ->count();

        $openTickets = SupportTicket::query()->whereIn('status', ['open', 'in_progress'])->count();
        $openAiFlags = AiModerationFlag::query()->where('status', 'open')->count();
        $fraudClusters = count(app(\App\Services\UserFraudGraphService::class)->ipClusters(2, 1000));

        $yesterday = DailyKpiSnapshot::query()
            ->where('snapshot_date', now()->subDay()->toDateString())
            ->first();

        $todayRollup = DailyKpiSnapshot::query()
            ->where('snapshot_date', today()->toDateString())
            ->first();

        $recentActivity = AdminActionLog::query()
            ->orderByDesc('id')
            ->limit(12)
            ->get()
            ->map(fn (AdminActionLog $log) => [
                'id' => $log->id,
                'actor_label' => $log->actor_label,
                'action' => $log->action,
                'resource_type' => $log->resource_type,
                'resource_id' => $log->resource_id,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'data' => [
                'open_reports' => $openReports,
                'open_appeals' => $openAppeals,
                'pending_media_reviews' => $pendingMedia,
                'reports_today' => $reportsToday,
                'new_users_today' => $newUsersToday,
                'suspended_users' => $suspendedUsers,
                'banned_users' => $bannedUsers,
                'shadowbanned_users' => $shadowbannedUsers,
                'sla_breaches' => $slaBreaches,
                'open_support_tickets' => $openTickets,
                'open_ai_flags' => $openAiFlags,
                'fraud_ip_clusters' => $fraudClusters,
                'rollup' => [
                    'yesterday' => $yesterday ? [
                        'date' => $yesterday->snapshot_date->toDateString(),
                        'active_users' => $yesterday->active_users,
                        'new_users' => $yesterday->new_users,
                        'matches_created' => $yesterday->matches_created,
                        'messages_sent' => $yesterday->messages_sent,
                        'revenue_cents' => $yesterday->revenue_cents,
                        'reports_created' => $yesterday->reports_created,
                    ] : null,
                    'today' => $todayRollup ? [
                        'date' => $todayRollup->snapshot_date->toDateString(),
                        'active_users' => $todayRollup->active_users,
                        'new_users' => $todayRollup->new_users,
                        'matches_created' => $todayRollup->matches_created,
                        'messages_sent' => $todayRollup->messages_sent,
                        'revenue_cents' => $todayRollup->revenue_cents,
                        'reports_created' => $todayRollup->reports_created,
                    ] : null,
                ],
                'recent_activity' => $recentActivity,
            ],
        ]);
    }
}
