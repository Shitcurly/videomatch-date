<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\Booking;
use App\Models\SafetyReport;
use App\Models\User;
use App\Models\UserBlock;
use App\Models\UserLoginEvent;
use App\Services\AdminActionLogger;
use App\Services\UserFraudGraphService;
use App\Services\UserRiskScoreService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Laravel\Sanctum\PersonalAccessToken;

class AdminUserController extends Controller
{
    public function __construct(
        private AdminActionLogger $audit,
        private UserRiskScoreService $risk,
        private UserFraudGraphService $fraud,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        $status = $request->query('status');

        $users = User::query()
            ->when($q !== '', function ($query) use ($q): void {
                $query->where(function ($inner) use ($q): void {
                    $inner->where('email', 'like', "%{$q}%")
                        ->orWhere('name', 'like', "%{$q}%")
                        ->orWhere('first_name', 'like', "%{$q}%");
                    if (ctype_digit($q)) {
                        $inner->orWhere('id', (int) $q);
                    }
                });
            })
            ->when(
                in_array($status, ['active', 'suspended', 'banned', 'shadowbanned'], true),
                fn ($query) => $query->where('status', $status),
            )
            ->with('profile:id,user_id,headline')
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(fn (User $user) => $this->listPayload($user));

        return response()->json(['data' => $users]);
    }

    public function show(int $id): JsonResponse
    {
        $user = User::query()
            ->with(['profile', 'introReel'])
            ->findOrFail($id);

        $reportsReceived = SafetyReport::query()->where('reported_id', $user->id)->count();
        $reportsFiled = SafetyReport::query()->where('reporter_id', $user->id)->count();
        $blocksReceived = UserBlock::query()->where('blocked_id', $user->id)->count();

        $sessions = PersonalAccessToken::query()
            ->where('tokenable_type', User::class)
            ->where('tokenable_id', $user->id)
            ->orderByDesc('last_used_at')
            ->limit(20)
            ->get()
            ->map(fn (PersonalAccessToken $token) => [
                'id' => $token->id,
                'device_name' => $token->name,
                'last_used_at' => $token->last_used_at?->toIso8601String(),
                'created_at' => $token->created_at?->toIso8601String(),
                'expires_at' => $token->expires_at?->toIso8601String(),
            ]);

        $loginHistory = UserLoginEvent::query()
            ->where('user_id', $user->id)
            ->orderByDesc('logged_in_at')
            ->limit(20)
            ->get()
            ->map(fn (UserLoginEvent $event) => [
                'id' => $event->id,
                'device_name' => $event->device_name,
                'ip_address' => $event->ip_address,
                'logged_in_at' => $event->logged_in_at?->toIso8601String(),
            ]);

        $bookings = Booking::query()
            ->where('user_id', $user->id)
            ->with('occurrence.themedEvent:id,title')
            ->orderByDesc('id')
            ->limit(20)
            ->get()
            ->map(fn (Booking $booking) => [
                'id' => $booking->id,
                'status' => $booking->status,
                'amount_cents' => $booking->amount_cents,
                'currency' => $booking->currency,
                'paid_at' => $booking->paid_at?->toIso8601String(),
                'themed_event_title' => $booking->occurrence?->themedEvent?->title,
            ]);

        $recentReports = SafetyReport::query()
            ->where('reported_id', $user->id)
            ->with('reporter:id,name')
            ->orderByDesc('id')
            ->limit(10)
            ->get()
            ->map(fn (SafetyReport $report) => [
                'id' => $report->id,
                'reason' => $report->reason,
                'status' => $report->status,
                'priority' => $report->priority,
                'reporter_name' => $report->reporter?->name,
                'created_at' => $report->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'data' => [
                ...$this->detailPayload($user),
                'stats' => [
                    'reports_received' => $reportsReceived,
                    'reports_filed' => $reportsFiled,
                    'blocks_received' => $blocksReceived,
                ],
                'sessions' => $sessions,
                'login_history' => $loginHistory,
                'bookings' => $bookings,
                'reports_received_list' => $recentReports,
                'verification' => [
                    'avatar_status' => $user->profile?->avatar_review_status ?? 'none',
                    'intro_reel_status' => $user->introReel?->moderation_status ?? 'none',
                ],
                'risk' => $this->risk->assess($user),
                'fraud_links' => $this->fraud->linkedAccountsFor($user),
            ],
        ]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['active', 'suspended', 'banned', 'shadowbanned'])],
            'reason' => ['nullable', 'string', 'max:1000'],
            'suspended_until' => ['nullable', 'date'],
        ]);

        $user = User::findOrFail($id);
        $previous = $user->status;

        $user->update([
            'status' => $data['status'],
            'status_reason' => $data['reason'] ?? null,
            'suspended_until' => $data['status'] === 'suspended'
                ? ($data['suspended_until'] ?? null)
                : null,
        ]);

        if (in_array($data['status'], ['suspended', 'banned'], true)) {
            $user->tokens()->delete();
        }

        $this->audit->log(
            $request,
            'user.status_updated',
            'user',
            $user->id,
            [
                'previous_status' => $previous,
                'new_status' => $data['status'],
                'reason' => $data['reason'] ?? null,
            ],
        );

        return response()->json([
            'message' => 'User status updated.',
            'data' => $this->detailPayload($user->fresh(['profile'])),
        ]);
    }

    private function listPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'status' => $user->status ?? 'active',
            'headline' => $user->profile?->headline,
            'created_at' => $user->created_at?->toIso8601String(),
            'email_verified' => $user->hasVerifiedEmail(),
        ];
    }

    private function detailPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'email' => $user->email,
            'status' => $user->status ?? 'active',
            'status_reason' => $user->status_reason,
            'suspended_until' => $user->suspended_until?->toIso8601String(),
            'country_code' => $user->country_code,
            'timezone' => $user->timezone,
            'email_verified' => $user->hasVerifiedEmail(),
            'created_at' => $user->created_at?->toIso8601String(),
            'profile' => $user->profile ? [
                'headline' => $user->profile->headline,
                'bio' => $user->profile->bio,
                'completion_percent' => $user->profile->completion_percent,
            ] : null,
        ];
    }
}
