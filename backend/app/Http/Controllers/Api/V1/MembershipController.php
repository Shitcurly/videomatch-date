<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\StripeMembershipService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MembershipController extends Controller
{
    public function __construct(
        private StripeMembershipService $membership,
    ) {}

    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->load('membershipSubscription');

        return response()->json([
            'data' => $this->membership->membershipPayload($user),
        ]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $data = $request->validate([
            'tier' => ['required', Rule::in(['member', 'atelier'])],
        ]);

        $user = $request->user();

        if (! $this->membership->isConfigured()) {
            $this->membership->activateDevMembership($user, $data['tier']);

            return response()->json([
                'message' => 'Membership activated (dev mode — Stripe not configured).',
                'data' => $this->membership->membershipPayload($user->fresh()->load('membershipSubscription')),
                'checkout_url' => null,
                'dev_mode' => true,
            ]);
        }

        $checkoutUrl = $this->membership->createCheckoutSession($user, $data['tier']);

        return response()->json([
            'message' => 'Redirect to Stripe to complete membership checkout.',
            'checkout_url' => $checkoutUrl,
            'dev_mode' => false,
        ]);
    }

    public function confirm(Request $request): JsonResponse
    {
        $request->validate([
            'session_id' => ['required', 'string'],
        ]);

        $user = $request->user();
        $this->membership->confirmCheckoutSession($user, $request->string('session_id'));

        return response()->json([
            'data' => $this->membership->membershipPayload($user->fresh()->load('membershipSubscription')),
        ]);
    }

    public function portal(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $this->membership->isConfigured()) {
            return response()->json([
                'message' => 'Stripe billing portal is not available in dev mode.',
            ], 503);
        }

        if (! $user->stripe_customer_id) {
            return response()->json([
                'message' => 'No billing account found. Subscribe to a plan first.',
            ], 422);
        }

        $url = $this->membership->createBillingPortalSession($user);

        return response()->json([
            'portal_url' => $url,
        ]);
    }
}
