<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Services\StripeCheckoutService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Stripe\Webhook;

class StripeWebhookController extends Controller
{
    public function __construct(
        private StripeCheckoutService $stripe,
    ) {}

    public function handle(Request $request): Response
    {
        $secret = config('stripe.webhook_secret');

        if (empty($secret)) {
            return response('Webhook not configured', 503);
        }

        try {
            $event = Webhook::constructEvent(
                $request->getContent(),
                $request->header('Stripe-Signature'),
                $secret
            );
        } catch (\Throwable $e) {
            return response('Invalid payload', 400);
        }

        if ($event->type === 'checkout.session.completed') {
            $session = $event->data->object;
            $bookingId = $session->metadata->booking_id ?? null;

            if ($bookingId) {
                $booking = Booking::find($bookingId);
                if ($booking) {
                    $this->stripe->markBookingPaid(
                        $booking,
                        is_string($session->payment_intent) ? $session->payment_intent : null
                    );
                }
            }
        }

        if ($event->type === 'checkout.session.expired') {
            $session = $event->data->object;
            $bookingId = $session->metadata->booking_id ?? null;
            if ($bookingId) {
                Booking::where('id', $bookingId)->where('status', 'pending')->update(['status' => 'cancelled']);
            }
        }

        return response('OK', 200);
    }
}
