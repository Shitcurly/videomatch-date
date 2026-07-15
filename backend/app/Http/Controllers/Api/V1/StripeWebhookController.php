<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Services\StripeCheckoutService;
use App\Services\StripeMembershipService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Stripe\Webhook;

class StripeWebhookController extends Controller
{
    public function __construct(
        private StripeCheckoutService $stripe,
        private StripeMembershipService $membership,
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

            if (($session->metadata->checkout_type ?? null) === 'membership') {
                $this->membership->handleCheckoutCompleted($session);
            } else {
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
        }

        if ($event->type === 'payment_intent.succeeded') {
            $intent = $event->data->object;
            $bookingId = $intent->metadata->booking_id ?? null;
            if ($bookingId) {
                $booking = Booking::find($bookingId);
                if ($booking) {
                    $cardDetails = $this->stripe->extractCardDetails($intent);
                    $this->stripe->markBookingPaid($booking, $intent->id, $cardDetails);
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

        if ($event->type === 'customer.subscription.updated') {
            $subscription = $event->data->object;
            $subscriptionId = $subscription->id ?? null;
            if ($subscriptionId) {
                $this->membership->syncSubscription($subscriptionId);
            }
        }

        if ($event->type === 'customer.subscription.deleted') {
            $subscription = $event->data->object;
            $subscriptionId = $subscription->id ?? null;
            if ($subscriptionId) {
                $this->membership->handleSubscriptionDeleted($subscriptionId);
            }
        }

        return response('OK', 200);
    }
}
