<?php

use App\Http\Controllers\Api\V1\Admin\SalonAdminController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BookingController;
use App\Http\Controllers\Api\V1\ConversationController;
use App\Http\Controllers\Api\V1\DiscoverController;
use App\Http\Controllers\Api\V1\IntroReelController;
use App\Http\Controllers\Api\V1\MatchController;
use App\Http\Controllers\Api\V1\MeetLinkController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\ReferenceDataController;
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
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
        Route::get('/google/config', [AuthController::class, 'googleConfig']);
        Route::post('/google', [AuthController::class, 'google']);
        Route::middleware('auth:sanctum')->group(function (): void {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
            Route::patch('/onboarding', [AuthController::class, 'completeOnboarding']);
            Route::post('/password', [AuthController::class, 'setPassword']);
        });
    });

    Route::middleware('auth:sanctum')->group(function (): void {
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
        Route::post('/discover/{targetId}/action', [DiscoverController::class, 'action']);

        Route::get('/matches', [MatchController::class, 'index']);

        Route::get('/conversations', [ConversationController::class, 'index']);
        Route::get('/conversations/{id}/messages', [ConversationController::class, 'messages']);
        Route::post('/conversations/{id}/messages', [ConversationController::class, 'send']);
        Route::post('/conversations/{id}/close', [ConversationController::class, 'close']);
        Route::get('/conversations/{id}/starters', [ConversationController::class, 'starters']);
        Route::get('/conversations/{id}/meet-links', [MeetLinkController::class, 'index']);
        Route::post('/conversations/{id}/meet-links', [MeetLinkController::class, 'store']);
        Route::delete('/conversations/{id}/meet-links/{linkId}', [MeetLinkController::class, 'destroy']);

        Route::get('/salon-rooms/{occurrenceId}', [SalonRoomController::class, 'show']);
        Route::get('/salon-rooms/{occurrenceId}/video', [SalonRoomController::class, 'videoSession']);
        Route::post('/salon-rooms/{occurrenceId}/interest', [SalonRoomController::class, 'expressInterest']);
    });

    Route::prefix('admin')->middleware('admin.key')->group(function (): void {
        Route::post('/salons', [SalonAdminController::class, 'store']);
        Route::patch('/salons/{id}', [SalonAdminController::class, 'update']);
        Route::delete('/salons/{id}', [SalonAdminController::class, 'destroy']);
        Route::post('/salons/sync-occurrences', [SalonAdminController::class, 'syncOccurrences']);
    });
});
