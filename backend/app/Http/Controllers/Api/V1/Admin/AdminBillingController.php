<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Services\AdminActionLogger;
use App\Services\StripeCheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminBillingController extends Controller
{
    public function __construct(
        private StripeCheckoutService $stripe,
        private AdminActionLogger $audit,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', 'paid');
        $userId = $request->query('user_id');

        $bookings = Booking::query()
            ->with(['user:id,name,email', 'occurrence.themedEvent:id,title'])
            ->when(
                in_array($status, ['pending', 'paid', 'cancelled', 'refunded'], true),
                fn ($q) => $q->where('status', $status),
            )
            ->when($userId, fn ($q) => $q->where('user_id', (int) $userId))
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn (Booking $booking) => [
                'id' => $booking->id,
                'status' => $booking->status,
                'amount_cents' => $booking->amount_cents,
                'currency' => $booking->currency,
                'paid_at' => $booking->paid_at?->toIso8601String(),
                'stripe_payment_intent_id' => $booking->stripe_payment_intent_id,
                'user' => $booking->user ? [
                    'id' => $booking->user->id,
                    'name' => $booking->user->name,
                    'email' => $booking->user->email,
                ] : null,
                'themed_event_title' => $booking->occurrence?->themedEvent?->title,
                'occurrence_starts_at' => $booking->occurrence?->starts_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $bookings]);
    }

    public function refund(Request $request, int $id): JsonResponse
    {
        $booking = Booking::findOrFail($id);

        if ($booking->status !== 'paid') {
            return response()->json(['message' => 'Only paid bookings can be refunded.'], 422);
        }

        if (! $this->stripe->isConfigured()) {
            return response()->json(['message' => 'Stripe is not configured.'], 503);
        }

        if (! $booking->stripe_payment_intent_id) {
            return response()->json(['message' => 'No payment intent on this booking.'], 422);
        }

        $this->stripe->refundPayment($booking);
        $this->stripe->releaseSeatForRefund($booking);

        $booking->update(['status' => 'refunded']);

        $this->audit->log(
            $request,
            'billing.refund',
            'booking',
            $booking->id,
            ['amount_cents' => $booking->amount_cents, 'user_id' => $booking->user_id],
        );

        return response()->json([
            'message' => 'Refund processed.',
            'data' => ['id' => $booking->id, 'status' => 'refunded'],
        ]);
    }
}
