<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\StripeCheckoutService;
use App\Services\StripeMembershipService;
use Illuminate\Http\JsonResponse;

class PaymentConfigController extends Controller
{
    public function __construct(
        private StripeCheckoutService $stripe,
        private StripeMembershipService $membership,
    ) {}

    public function show(): JsonResponse
    {
        $configured = $this->stripe->isConfigured();

        return response()->json([
            'data' => [
                'stripe_enabled' => $configured,
                'publishable_key' => config('stripe.publishable_key'),
                'currency' => config('stripe.currency', 'usd'),
                'provider' => $configured ? 'stripe_checkout' : 'dev_mode',
                'message' => $configured
                    ? 'Payments are processed securely by Stripe.'
                    : 'Dev mode: bookings and memberships activate without payment until Stripe is configured.',
                'membership_plans' => array_values($this->membership->planCatalog()),
            ],
        ]);
    }
}
