<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\SalonOccurrence;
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
            ->with(['occurrence.salon'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => BookingResource::collection($bookings),
        ]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $request->validate([
            'occurrence_id' => ['required', 'integer', 'exists:salon_occurrences,id'],
        ]);

        $occurrence = SalonOccurrence::with('salon')->findOrFail($request->integer('occurrence_id'));

        if (! $occurrence->isBookable()) {
            return response()->json(['message' => 'This salon is full or no longer available.'], 422);
        }

        $user = $request->user();

        // A user has at most one booking row per occurrence (unique constraint
        // on user_id + salon_occurrence_id), regardless of status.
        $existing = Booking::query()
            ->where('user_id', $user->id)
            ->where('salon_occurrence_id', $occurrence->id)
            ->first();

        if ($existing?->status === 'paid') {
            return response()->json(['message' => 'You already have a seat for this salon.'], 422);
        }

        if ($existing) {
            // Reuse the existing row. Reviving a cancelled/refunded booking here
            // avoids a duplicate INSERT that would violate the unique constraint
            // and surface as a 500. Reset payment state so a fresh checkout runs.
            $existing->update([
                'status' => 'pending',
                'amount_cents' => $occurrence->salon->price_cents,
                'currency' => config('stripe.currency', 'usd'),
                'stripe_checkout_session_id' => null,
                'stripe_payment_intent_id' => null,
                'paid_at' => null,
            ]);
            $booking = $existing;
        } else {
            $booking = Booking::create([
                'user_id' => $user->id,
                'salon_occurrence_id' => $occurrence->id,
                'status' => 'pending',
                'amount_cents' => $occurrence->salon->price_cents,
                'currency' => config('stripe.currency', 'usd'),
            ]);
        }

        if (! $this->stripe->isConfigured()) {
            $this->stripe->markBookingPaid($booking);

            return response()->json([
                'message' => 'Booking confirmed (dev mode — Stripe not configured).',
                'data' => new BookingResource($booking->load(['occurrence.salon'])),
                'checkout_url' => null,
                'dev_mode' => true,
            ]);
        }

        $checkoutUrl = $this->stripe->createCheckoutSession($booking, $user, $occurrence);

        return response()->json([
            'message' => 'Redirect to Stripe to complete payment.',
            'data' => new BookingResource($booking->load(['occurrence.salon'])),
            'checkout_url' => $checkoutUrl,
            'dev_mode' => false,
        ]);
    }

    public function confirm(Request $request): JsonResponse
    {
        $request->validate([
            'session_id' => ['required', 'string'],
        ]);

        $booking = Booking::query()
            ->where('user_id', $request->user()->id)
            ->where('stripe_checkout_session_id', $request->string('session_id'))
            ->with(['occurrence.salon'])
            ->first();

        if (! $booking) {
            return response()->json(['message' => 'Booking not found.'], 404);
        }

        if ($booking->status !== 'paid' && $this->stripe->isConfigured()) {
            \Stripe\Stripe::setApiKey(config('stripe.secret'));
            $session = \Stripe\Checkout\Session::retrieve($request->string('session_id'));

            if ($session->payment_status === 'paid') {
                $this->stripe->markBookingPaid(
                    $booking,
                    is_string($session->payment_intent) ? $session->payment_intent : $session->payment_intent?->id
                );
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
