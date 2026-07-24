<?php

use App\Http\Controllers\Api\V1\Admin\AdminAiModerationController;
use App\Http\Controllers\Api\V1\Admin\AdminAuditController;
use App\Http\Controllers\Api\V1\Admin\AdminAuthController;
use App\Http\Controllers\Api\V1\Admin\AdminBillingController;
use App\Http\Controllers\Api\V1\Admin\AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\AdminFraudController;
use App\Http\Controllers\Api\V1\Admin\AdminSupportTicketController;
use App\Http\Controllers\Api\V1\Admin\AdminUserController;
use App\Http\Controllers\Api\V1\Admin\AppealController as AdminAppealController;
use App\Http\Controllers\Api\V1\Admin\MediaReviewController;
use App\Http\Controllers\Api\V1\Admin\ModerationCaseController;
use App\Http\Controllers\Api\V1\Admin\ModerationController;
use App\Http\Controllers\Api\V1\Admin\ThemedEventAdminController;
use App\Http\Controllers\Api\V1\AppealController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BookingController;
use App\Http\Controllers\Api\V1\MembershipController;
use App\Http\Controllers\Api\V1\PaymentConfigController;
use App\Http\Controllers\Api\V1\ConversationController;
use App\Http\Controllers\Api\V1\DiscoverController;
use App\Http\Controllers\Api\V1\EmailVerificationController;
use App\Http\Controllers\Api\V1\GiphyController;
use App\Http\Controllers\Api\V1\IntroReelController;
use App\Http\Controllers\Api\V1\MatchController;
use App\Http\Controllers\Api\V1\MeetLinkController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\PasswordResetController;
use App\Http\Controllers\Api\V1\PhotoController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\PushSubscriptionController;
use App\Http\Controllers\Api\V1\ReferenceDataController;
use App\Http\Controllers\Api\V1\SafetyController;
use App\Http\Controllers\Api\V1\ThemedEventController;
use App\Http\Controllers\Api\V1\ThemedEventRoomController;
use App\Http\Controllers\Api\V1\StripeWebhookController;
use App\Http\Controllers\Api\V1\SupportTicketController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', fn () => response()->json([
        'status' => 'ok',
        'service' => 'videomatch-api',
        'time' => now()->toIso8601String(),
    ]));

    Route::post('/stripe/webhook', [StripeWebhookController::class, 'handle']);

    Route::get('/themed-events', [ThemedEventController::class, 'index']);
    Route::get('/themed-events/{slug}', [ThemedEventController::class, 'show']);
    Route::get('/themed-events/{slug}/occurrences', [ThemedEventController::class, 'occurrences']);
    Route::get('/payments/config', [PaymentConfigController::class, 'show']);

    Route::prefix('reference')->group(function (): void {
        Route::get('/countries', [ReferenceDataController::class, 'countries']);
        Route::get('/ethnicities', [ReferenceDataController::class, 'ethnicities']);
        Route::get('/timezones', [ReferenceDataController::class, 'timezones']);
    });

    Route::prefix('auth')->group(function (): void {
        Route::middleware('throttle:auth')->group(function (): void {
            Route::post('/register', [AuthController::class, 'register']);
            Route::post('/login', [AuthController::class, 'login']);
            Route::post('/google', [AuthController::class, 'google']);
            Route::post('/otp/request', [AuthController::class, 'requestOtp']);
            Route::post('/otp/verify', [AuthController::class, 'verifyOtp']);
            Route::post('/password/forgot', [PasswordResetController::class, 'forgot']);
            Route::post('/password/reset', [PasswordResetController::class, 'reset']);
        });
        Route::get('/google/config', [AuthController::class, 'googleConfig']);

        Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
            ->middleware('signed')
            ->name('verification.verify');

        Route::middleware('auth:sanctum')->group(function (): void {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::post('/logout-all', [AuthController::class, 'logoutAll']);
            Route::get('/me', [AuthController::class, 'me']);
            Route::patch('/onboarding', [AuthController::class, 'completeOnboarding']);
            Route::post('/password', [AuthController::class, 'setPassword']);
            Route::post('/email/verification-notification', [EmailVerificationController::class, 'resend'])
                ->middleware('throttle:auth')
                ->name('verification.send');
        });
    });

    Route::post('/appeals/submit', [AppealController::class, 'submit'])
        ->middleware('throttle:auth');

    Route::middleware(['auth:sanctum', 'throttle:api', 'verified.email'])->group(function (): void {
        Route::get('/appeals', [AppealController::class, 'show']);
        Route::post('/appeals', [AppealController::class, 'store']);
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::patch('/profile', [ProfileController::class, 'update']);
        Route::patch('/profile/location', [ProfileController::class, 'updateLocation']);
        Route::patch('/profile/sections/{section}', [ProfileController::class, 'updateSection'])
            ->where('section', 'appearance|education|personality|skills');
        Route::post('/profile/avatar', [ProfileController::class, 'uploadAvatar']);
        Route::get('/profile/completion', [ProfileController::class, 'completion']);

        Route::get('/profile/photos', [PhotoController::class, 'index']);
        Route::post('/profile/photos', [PhotoController::class, 'store']);
        Route::patch('/profile/photos/{id}/primary', [PhotoController::class, 'setPrimary']);
        Route::delete('/profile/photos/{id}', [PhotoController::class, 'destroy']);

        Route::get('/intro-reel', [IntroReelController::class, 'show']);
        Route::post('/intro-reel', [IntroReelController::class, 'store']);
        Route::delete('/intro-reel', [IntroReelController::class, 'destroy']);

        Route::get('/bookings', [BookingController::class, 'index']);
        Route::post('/bookings/checkout', [BookingController::class, 'checkout']);
        Route::post('/bookings/confirm', [BookingController::class, 'confirm']);
        Route::delete('/bookings/{id}', [BookingController::class, 'cancelPending']);

        Route::get('/membership', [MembershipController::class, 'show']);
        Route::post('/membership/checkout', [MembershipController::class, 'checkout']);
        Route::post('/membership/confirm', [MembershipController::class, 'confirm']);
        Route::post('/membership/portal', [MembershipController::class, 'portal']);

        Route::get('/discover/today', [DiscoverController::class, 'today']);
        Route::get('/discover/likes', [DiscoverController::class, 'likes']);
        Route::post('/discover/{targetId}/action', [DiscoverController::class, 'action'])
            ->middleware('throttle:interactions');

        Route::get('/matches', [MatchController::class, 'index']);

        Route::get('/safety/blocks', [SafetyController::class, 'index']);
        Route::get('/safety/block/{userId}/status', [SafetyController::class, 'status']);
        Route::post('/safety/block', [SafetyController::class, 'block'])
            ->middleware('throttle:interactions');
        Route::delete('/safety/block/{userId}', [SafetyController::class, 'unblock']);
        Route::post('/safety/report', [SafetyController::class, 'report'])
            ->middleware('throttle:interactions');

        Route::post('/support/tickets', [SupportTicketController::class, 'store'])
            ->middleware('throttle:interactions');
        Route::get('/support/tickets', [SupportTicketController::class, 'index']);
        Route::get('/support/tickets/{id}', [SupportTicketController::class, 'show']);

        Route::get('/push/config', [PushSubscriptionController::class, 'config']);
        Route::post('/push/subscribe', [PushSubscriptionController::class, 'store']);
        Route::delete('/push/subscribe', [PushSubscriptionController::class, 'destroy']);

        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead']);
        Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead']);
        Route::delete('/notifications', [NotificationController::class, 'destroyAll']);
        Route::delete('/notifications/{id}', [NotificationController::class, 'destroy']);

        Route::get('/conversations', [ConversationController::class, 'index']);
        Route::get('/conversations/{id}', [ConversationController::class, 'show']);
        Route::get('/conversations/{id}/messages', [ConversationController::class, 'messages']);
        Route::post('/conversations/{id}/messages', [ConversationController::class, 'send'])
            ->middleware('throttle:interactions');
        Route::get('/giphy/trending', [GiphyController::class, 'trending'])
            ->middleware('throttle:interactions');
        Route::get('/giphy/search', [GiphyController::class, 'search'])
            ->middleware('throttle:interactions');
        Route::post('/conversations/{id}/read', [ConversationController::class, 'markRead']);
        Route::post('/conversations/{id}/attachments', [ConversationController::class, 'sendAttachment'])
            ->middleware('throttle:interactions');
        Route::patch('/conversations/{id}/messages/{messageId}', [ConversationController::class, 'updateMessage'])
            ->middleware('throttle:interactions');
        Route::delete('/conversations/{id}/messages/{messageId}', [ConversationController::class, 'deleteMessage'])
            ->middleware('throttle:interactions');
        Route::post('/conversations/{id}/messages/{messageId}/react', [ConversationController::class, 'react'])
            ->middleware('throttle:interactions');
        Route::post('/conversations/{id}/close', [ConversationController::class, 'close']);
        Route::get('/conversations/{id}/starters', [ConversationController::class, 'starters']);
        Route::get('/conversations/{id}/suggestions', [ConversationController::class, 'suggestions']);
        Route::get('/conversations/{id}/media', [ConversationController::class, 'media']);
        Route::post('/conversations/{id}/pin', [ConversationController::class, 'pin']);
        Route::delete('/conversations/{id}/pin', [ConversationController::class, 'unpin']);
        Route::get('/conversations/{id}/meet-links', [MeetLinkController::class, 'index']);
        Route::post('/conversations/{id}/meet-links', [MeetLinkController::class, 'store']);
        Route::post('/conversations/{id}/meet-links/{linkId}/join', [MeetLinkController::class, 'join']);
        Route::delete('/conversations/{id}/meet-links/{linkId}', [MeetLinkController::class, 'destroy']);

        Route::get('/themed-event-rooms/{occurrenceId}', [ThemedEventRoomController::class, 'show']);
        Route::get('/themed-event-rooms/{occurrenceId}/video', [ThemedEventRoomController::class, 'videoSession']);
        Route::post('/themed-event-rooms/{occurrenceId}/interest', [ThemedEventRoomController::class, 'expressInterest'])
            ->middleware('throttle:interactions');
    });

    Route::prefix('admin')->group(function (): void {
        Route::post('/auth/login', [AdminAuthController::class, 'login'])
            ->middleware('throttle:auth');
        Route::post('/auth/mfa', [AdminAuthController::class, 'verifyMfa'])
            ->middleware('throttle:auth');

        Route::middleware('admin.user')->group(function (): void {
            Route::post('/auth/logout', [AdminAuthController::class, 'logout']);
            Route::get('/auth/me', [AdminAuthController::class, 'me']);
            Route::get('/auth/mfa/setup', [AdminAuthController::class, 'mfaSetup']);
            Route::post('/auth/mfa/enable', [AdminAuthController::class, 'enableMfa']);
            Route::post('/auth/mfa/disable', [AdminAuthController::class, 'disableMfa']);

            Route::get('/dashboard/overview', [AdminDashboardController::class, 'overview'])
                ->middleware('admin.permission:dashboard.view');

            Route::get('/users', [AdminUserController::class, 'index'])
                ->middleware('admin.permission:users.view');
            Route::get('/users/{id}', [AdminUserController::class, 'show'])
                ->middleware('admin.permission:users.view');
            Route::patch('/users/{id}/status', [AdminUserController::class, 'updateStatus'])
                ->middleware('admin.permission:users.moderate');

            Route::get('/audit/logs', [AdminAuditController::class, 'index'])
                ->middleware('admin.permission:audit.view');
        });

        Route::middleware('admin.access')->group(function (): void {
            Route::get('/themed-events', [ThemedEventAdminController::class, 'index'])
                ->middleware('admin.permission:themed_events.view');
            Route::get('/themed-events/{id}', [ThemedEventAdminController::class, 'show'])
                ->middleware('admin.permission:themed_events.view');
            Route::post('/themed-events', [ThemedEventAdminController::class, 'store'])
                ->middleware('admin.permission:themed_events.update');
            Route::patch('/themed-events/{id}', [ThemedEventAdminController::class, 'update'])
                ->middleware('admin.permission:themed_events.update');
            Route::post('/themed-events/{id}/image', [ThemedEventAdminController::class, 'uploadImage'])
                ->middleware('admin.permission:themed_events.update');
            Route::delete('/themed-events/{id}/image', [ThemedEventAdminController::class, 'removeImage'])
                ->middleware('admin.permission:themed_events.update');
            Route::delete('/themed-events/{id}', [ThemedEventAdminController::class, 'destroy'])
                ->middleware('admin.permission:themed_events.update');
            Route::post('/themed-events/sync-occurrences', [ThemedEventAdminController::class, 'syncOccurrences'])
                ->middleware('admin.permission:themed_events.update');
            Route::post('/themed-events/{id}/sync-occurrences', [ThemedEventAdminController::class, 'syncThemedEventOccurrences'])
                ->middleware('admin.permission:themed_events.update');
            Route::patch('/themed-event-occurrences/{id}', [ThemedEventAdminController::class, 'updateOccurrence'])
                ->middleware('admin.permission:themed_events.update');

            Route::get('/moderation/reports', [ModerationController::class, 'index'])
                ->middleware('admin.permission:moderation.view');
            Route::get('/moderation/reports/{id}', [ModerationController::class, 'show'])
                ->middleware('admin.permission:moderation.view');
            Route::get('/moderation/reports/{id}/messages', [ModerationController::class, 'messages'])
                ->middleware('admin.permission:messages.view');
            Route::patch('/moderation/reports/{id}', [ModerationController::class, 'update'])
                ->middleware('admin.permission:moderation.update');
            Route::post('/moderation/reports/{id}/assign', [ModerationController::class, 'assign'])
                ->middleware('admin.permission:moderation.update');

            Route::get('/moderation/cases', [ModerationCaseController::class, 'index'])
                ->middleware('admin.permission:moderation.view');
            Route::get('/moderation/cases/{id}', [ModerationCaseController::class, 'show'])
                ->middleware('admin.permission:moderation.view');
            Route::post('/moderation/cases/{id}/escalate', [ModerationCaseController::class, 'escalate'])
                ->middleware('admin.permission:moderation.update');

            Route::get('/moderation/media', [MediaReviewController::class, 'index'])
                ->middleware('admin.permission:media.view');
            Route::post('/moderation/media/{type}/{id}', [MediaReviewController::class, 'decide'])
                ->middleware('admin.permission:media.update');

            Route::get('/appeals', [AdminAppealController::class, 'index'])
                ->middleware('admin.permission:appeals.view');
            Route::get('/appeals/{id}', [AdminAppealController::class, 'show'])
                ->middleware('admin.permission:appeals.view');
            Route::patch('/appeals/{id}/resolve', [AdminAppealController::class, 'resolve'])
                ->middleware('admin.permission:appeals.update');

            Route::get('/billing/payments', [AdminBillingController::class, 'index'])
                ->middleware('admin.permission:billing.view');
            Route::post('/billing/payments/{id}/refund', [AdminBillingController::class, 'refund'])
                ->middleware('admin.permission:billing.refund');

            Route::get('/support/tickets', [AdminSupportTicketController::class, 'index'])
                ->middleware('admin.permission:support.view');
            Route::get('/support/tickets/{id}', [AdminSupportTicketController::class, 'show'])
                ->middleware('admin.permission:support.view');
            Route::patch('/support/tickets/{id}', [AdminSupportTicketController::class, 'update'])
                ->middleware('admin.permission:support.update');
            Route::post('/support/tickets/{id}/assign', [AdminSupportTicketController::class, 'assign'])
                ->middleware('admin.permission:support.update');
            Route::post('/support/tickets/{id}/reply', [AdminSupportTicketController::class, 'reply'])
                ->middleware('admin.permission:support.update');

            Route::get('/moderation/ai-flags', [AdminAiModerationController::class, 'index'])
                ->middleware('admin.permission:ai_moderation.view');
            Route::post('/moderation/ai-flags/{id}/decide', [AdminAiModerationController::class, 'decide'])
                ->middleware('admin.permission:ai_moderation.update');

            Route::get('/fraud/clusters', [AdminFraudController::class, 'clusters'])
                ->middleware('admin.permission:fraud.view');
            Route::get('/fraud/users/{userId}/links', [AdminFraudController::class, 'userLinks'])
                ->middleware('admin.permission:fraud.view');
        });
    });
});
