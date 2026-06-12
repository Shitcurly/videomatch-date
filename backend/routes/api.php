<?php

use App\Http\Controllers\Api\V1\Admin\ModerationController;
use App\Http\Controllers\Api\V1\Admin\SalonAdminController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BookingController;
use App\Http\Controllers\Api\V1\ConversationController;
use App\Http\Controllers\Api\V1\DiscoverController;
use App\Http\Controllers\Api\V1\EmailVerificationController;
use App\Http\Controllers\Api\V1\IntroReelController;
use App\Http\Controllers\Api\V1\MatchController;
use App\Http\Controllers\Api\V1\MeetLinkController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\PushSubscriptionController;
use App\Http\Controllers\Api\V1\ReferenceDataController;
use App\Http\Controllers\Api\V1\SafetyController;
use App\Http\Controllers\Api\V1\SalonController;
use App\Http\Controllers\Api\V1\SalonRoomController;
use App\Http\Controllers\Api\V1\StripeWebhookController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', fn () => response()->json([
        'status' => 'ok',
        'service' => 'videomatch-api',
        'time' => now()->toIso8601String(),
    ]));

    Route::post('/stripe/webhook', [StripeWebhookController::class, 'handle']);

    Route::get('/salons', [SalonController::class, 'index']);
    Route::get('/salons/{slug}', [SalonController::class, 'show']);
    Route::get('/salons/{slug}/occurrences', [SalonController::class, 'occurrences']);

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

    Route::middleware(['auth:sanctum', 'throttle:api', 'verified.email'])->group(function (): void {
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::patch('/profile', [ProfileController::class, 'update']);
        Route::patch('/profile/sections/{section}', [ProfileController::class, 'updateSection'])
            ->where('section', 'appearance|education|personality|skills');
        Route::post('/profile/avatar', [ProfileController::class, 'uploadAvatar']);
        Route::get('/profile/completion', [ProfileController::class, 'completion']);

        Route::get('/intro-reel', [IntroReelController::class, 'show']);
        Route::post('/intro-reel', [IntroReelController::class, 'store']);
        Route::delete('/intro-reel', [IntroReelController::class, 'destroy']);

        Route::get('/bookings', [BookingController::class, 'index']);
        Route::post('/bookings/checkout', [BookingController::class, 'checkout']);
        Route::post('/bookings/confirm', [BookingController::class, 'confirm']);
        Route::delete('/bookings/{id}', [BookingController::class, 'cancelPending']);

        Route::get('/discover/today', [DiscoverController::class, 'today']);
        Route::post('/discover/{targetId}/action', [DiscoverController::class, 'action'])
            ->middleware('throttle:interactions');

        Route::get('/matches', [MatchController::class, 'index']);

        Route::post('/safety/block', [SafetyController::class, 'block'])
            ->middleware('throttle:interactions');
        Route::delete('/safety/block/{userId}', [SafetyController::class, 'unblock']);
        Route::post('/safety/report', [SafetyController::class, 'report'])
            ->middleware('throttle:interactions');

        Route::post('/push/subscribe', [PushSubscriptionController::class, 'store']);
        Route::delete('/push/subscribe', [PushSubscriptionController::class, 'destroy']);

        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead']);
        Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead']);

        Route::get('/conversations', [ConversationController::class, 'index']);
        Route::get('/conversations/{id}', [ConversationController::class, 'show']);
        Route::get('/conversations/{id}/messages', [ConversationController::class, 'messages']);
        Route::post('/conversations/{id}/messages', [ConversationController::class, 'send'])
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
        Route::delete('/conversations/{id}/meet-links/{linkId}', [MeetLinkController::class, 'destroy']);

        Route::get('/salon-rooms/{occurrenceId}', [SalonRoomController::class, 'show']);
        Route::get('/salon-rooms/{occurrenceId}/video', [SalonRoomController::class, 'videoSession']);
        Route::post('/salon-rooms/{occurrenceId}/interest', [SalonRoomController::class, 'expressInterest'])
            ->middleware('throttle:interactions');
    });

    Route::prefix('admin')->middleware('admin.key')->group(function (): void {
        Route::post('/salons', [SalonAdminController::class, 'store']);
        Route::patch('/salons/{id}', [SalonAdminController::class, 'update']);
        Route::delete('/salons/{id}', [SalonAdminController::class, 'destroy']);
        Route::post('/salons/sync-occurrences', [SalonAdminController::class, 'syncOccurrences']);

        Route::get('/moderation/reports', [ModerationController::class, 'index']);
        Route::patch('/moderation/reports/{id}', [ModerationController::class, 'update']);
    });
});
