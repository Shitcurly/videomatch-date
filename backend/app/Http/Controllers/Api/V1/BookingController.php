<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\ThemedEventOccurrence;
use App\Services\StripeCheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function __construct(
        private StripeCheckoutService $stripe,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $bookings = Booking::query()
            ->where('user_id', $request->user()->id)
            ->with(['occurrence.themedEvent'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => BookingResource::collection($bookings),
        ]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $request->validate([
            'occurrence_id' => ['required', 'integer', 'exists:themed_event_occurrences,id'],
        ]);

        $occurrence = ThemedEventOccurrence::with('themedEvent')->findOrFail($request->integer('occurrence_id'));

        if (! $occurrence->isBookable()) {
            return response()->json(['message' => 'This themed event is full or no longer available.'], 422);
        }

        $user = $request->user();

        // A user has at most one booking row per occurrence (unique constraint
        // on user_id + themed_event_occurrence_id), regardless of status.
        $existing = Booking::query()
            ->where('user_id', $user->id)
            ->where('themed_event_occurrence_id', $occurrence->id)
            ->first();

        if ($existing?->status === 'paid') {
            return response()->json(['message' => 'You already have a seat for this themed event.'], 422);
        }

        if ($existing) {
            // Reuse the existing row. Reviving a cancelled/refunded booking here
            // avoids a duplicate INSERT that would violate the unique constraint
            // and surface as a 500. Reset payment state so a fresh checkout runs.
            $existing->update([
                'status' => 'pending',
                'amount_cents' => $occurrence->themedEvent->price_cents,
                'currency' => config('stripe.currency', 'usd'),
                'stripe_checkout_session_id' => null,
                'stripe_payment_intent_id' => null,
                'paid_at' => null,
            ]);
            $booking = $existing;
        } else {
            $booking = Booking::create([
                'user_id' => $user->id,
                'themed_event_occurrence_id' => $occurrence->id,
                'status' => 'pending',
                'amount_cents' => $occurrence->themedEvent->price_cents,
                'currency' => config('stripe.currency', 'usd'),
            ]);
        }

        if (! $this->stripe->isConfigured()) {
            $this->stripe->markBookingPaid($booking);

            return response()->json([
                'message' => 'Booking confirmed (dev mode — Stripe not configured).',
                'data' => new BookingResource($booking->load(['occurrence.themedEvent'])),
                'client_secret' => null,
                'publishable_key' => null,
                'dev_mode' => true,
            ]);
        }

        $intent = $this->stripe->createPaymentIntent($booking, $user, $occurrence);

        return response()->json([
            'message' => 'Complete payment to reserve your seat.',
            'data' => new BookingResource($booking->load(['occurrence.themedEvent'])),
            'client_secret' => $intent->client_secret,
            'publishable_key' => config('stripe.publishable_key'),
            'dev_mode' => false,
        ]);
    }

    public function confirm(Request $request): JsonResponse
    {
        $request->validate([
            'payment_intent_id' => ['required', 'string'],
        ]);

        $booking = Booking::query()
            ->where('user_id', $request->user()->id)
            ->where('stripe_payment_intent_id', $request->string('payment_intent_id'))
            ->with(['occurrence.themedEvent'])
            ->first();

        if (! $booking) {
            return response()->json(['message' => 'Booking not found.'], 404);
        }

        if ($booking->status !== 'paid' && $this->stripe->isConfigured()) {
            \Stripe\Stripe::setApiKey(config('stripe.secret'));
            $intent = \Stripe\PaymentIntent::retrieve($request->string('payment_intent_id'));

            if ($intent->status === 'succeeded') {
                $cardDetails = $this->stripe->extractCardDetails($intent);
                $this->stripe->markBookingPaid($booking, $intent->id, $cardDetails);
                $booking->refresh();
            }
        }

        return response()->json([
            'data' => new BookingResource($booking),
        ]);
    }

    public function cancelPending(Request $request, int $id): JsonResponse
    {
        $booking = Booking::query()
            ->where('user_id', $request->user()->id)
            ->where('id', $id)
            ->where('status', 'pending')
            ->firstOrFail();

        $booking->update(['status' => 'cancelled']);

        return response()->json(['message' => 'Booking cancelled.']);
    }
}
