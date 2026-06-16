<?php

namespace App\Services;

use App\Mail\MembershipWelcomeMail;
use App\Models\MembershipSubscription;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Stripe\BillingPortal\Session as BillingPortalSession;
use Stripe\Checkout\Session;
use Stripe\Customer;
use Stripe\Stripe;
use Stripe\Subscription;

class StripeMembershipService
{
    public function isConfigured(): bool
    {
        return ! empty(config('stripe.secret'));
    }

    /** @return array<string, array{label: string, amount_cents: int, price_formatted: string}> */
    public function planCatalog(): array
    {
        $currency = config('stripe.currency', 'usd');
        $symbol = $currency === 'usd' ? '$' : strtoupper($currency).' ';

        $plans = [];
        foreach (['member', 'atelier'] as $tier) {
            $plan = config("stripe.membership.{$tier}");
            $cents = (int) ($plan['amount_cents'] ?? 0);
            $plans[$tier] = [
                'tier' => $tier,
                'label' => $plan['label'] ?? ucfirst($tier),
                'amount_cents' => $cents,
                'price_formatted' => $symbol.number_format($cents / 100, 2).'/mo',
            ];
        }

        return $plans;
    }

    public function membershipPayload(User $user): array
    {
        $subscription = $user->membershipSubscription;
        $plans = $this->planCatalog();

        return [
            'tier' => $user->membership_tier ?? 'guest',
            'tier_label' => $user->membershipTierLabel(),
            'is_paid' => $user->hasPaidMembership(),
            'stripe_enabled' => $this->isConfigured(),
            'plans' => array_values($plans),
            'subscription' => $subscription ? [
                'status' => $subscription->status,
                'tier' => $subscription->tier,
                'current_period_end' => $subscription->current_period_end?->toIso8601String(),
                'cancelled_at' => $subscription->cancelled_at?->toIso8601String(),
            ] : null,
        ];
    }

    public function createCheckoutSession(User $user, string $tier): string
    {
        $this->assertValidTier($tier);
        Stripe::setApiKey(config('stripe.secret'));

        $customerId = $this->ensureStripeCustomer($user);
        $frontend = rtrim(config('videomatch.frontend_url'), '/');
        $plan = config("stripe.membership.{$tier}");

        $lineItem = isset($plan['price_id']) && $plan['price_id']
            ? ['price' => $plan['price_id'], 'quantity' => 1]
            : [
                'quantity' => 1,
                'price_data' => [
                    'currency' => config('stripe.currency', 'usd'),
                    'unit_amount' => (int) $plan['amount_cents'],
                    'recurring' => ['interval' => 'month'],
                    'product_data' => [
                        'name' => 'VideoMatch '.$plan['label'],
                        'description' => 'Monthly '.$plan['label'].' membership',
                    ],
                ],
            ];

        $session = Session::create([
            'mode' => 'subscription',
            'customer' => $customerId,
            'line_items' => [$lineItem],
            'success_url' => $frontend.'/settings/membership?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => $frontend.'/settings/membership?cancelled=1',
            'metadata' => [
                'checkout_type' => 'membership',
                'user_id' => (string) $user->id,
                'tier' => $tier,
            ],
            'subscription_data' => [
                'metadata' => [
                    'user_id' => (string) $user->id,
                    'tier' => $tier,
                ],
            ],
        ]);

        return $session->url;
    }

    public function createBillingPortalSession(User $user): string
    {
        Stripe::setApiKey(config('stripe.secret'));
        $customerId = $this->ensureStripeCustomer($user);
        $frontend = rtrim(config('videomatch.frontend_url'), '/');

        $session = BillingPortalSession::create([
            'customer' => $customerId,
            'return_url' => $frontend.'/settings/membership',
        ]);

        return $session->url;
    }

    public function activateDevMembership(User $user, string $tier): MembershipSubscription
    {
        $this->assertValidTier($tier);

        $subscription = MembershipSubscription::updateOrCreate(
            ['user_id' => $user->id],
            [
                'tier' => $tier,
                'stripe_subscription_id' => null,
                'stripe_price_id' => null,
                'status' => 'active',
                'current_period_end' => now()->addMonth(),
                'cancelled_at' => null,
            ],
        );

        $user->update(['membership_tier' => $tier]);

        $this->sendWelcomeEmail($user->fresh(), $tier);

        return $subscription;
    }

    public function confirmCheckoutSession(User $user, string $sessionId): void
    {
        if (! $this->isConfigured()) {
            return;
        }

        Stripe::setApiKey(config('stripe.secret'));
        $session = Session::retrieve($sessionId);

        if (($session->metadata->checkout_type ?? null) !== 'membership') {
            return;
        }

        if ((int) ($session->metadata->user_id ?? 0) !== $user->id) {
            return;
        }

        $subscriptionId = is_string($session->subscription) ? $session->subscription : $session->subscription?->id;
        if ($subscriptionId) {
            $this->syncSubscription($subscriptionId);
        }
    }

    public function handleCheckoutCompleted(object $session): void
    {
        if (($session->metadata->checkout_type ?? null) !== 'membership') {
            return;
        }

        $subscriptionId = is_string($session->subscription) ? $session->subscription : $session->subscription?->id;
        if ($subscriptionId) {
            $this->syncSubscription($subscriptionId, sendWelcome: true);
        }
    }

    public function syncSubscription(string $subscriptionId, bool $sendWelcome = false): void
    {
        Stripe::setApiKey(config('stripe.secret'));
        $stripeSub = Subscription::retrieve($subscriptionId);

        $userId = (int) ($stripeSub->metadata->user_id ?? 0);
        $tier = (string) ($stripeSub->metadata->tier ?? 'member');

        if (! $userId) {
            return;
        }

        $user = User::find($userId);
        if (! $user) {
            return;
        }

        $wasPaid = $user->hasPaidMembership();
        $status = (string) $stripeSub->status;
        $active = in_array($status, ['active', 'trialing'], true);
        $periodEnd = isset($stripeSub->current_period_end)
            ? now()->createFromTimestamp($stripeSub->current_period_end)
            : null;

        $priceId = $stripeSub->items->data[0]->price->id ?? null;

        MembershipSubscription::updateOrCreate(
            ['user_id' => $user->id],
            [
                'tier' => $tier,
                'stripe_subscription_id' => $stripeSub->id,
                'stripe_price_id' => $priceId,
                'status' => $status,
                'current_period_end' => $periodEnd,
                'cancelled_at' => $active ? null : now(),
            ],
        );

        $user->update([
            'membership_tier' => $active ? $tier : 'guest',
            'stripe_customer_id' => is_string($stripeSub->customer) ? $stripeSub->customer : $user->stripe_customer_id,
        ]);

        if ($sendWelcome && $active && ! $wasPaid) {
            $this->sendWelcomeEmail($user->fresh(), $tier);
        }
    }

    public function handleSubscriptionDeleted(string $subscriptionId): void
    {
        $record = MembershipSubscription::query()
            ->where('stripe_subscription_id', $subscriptionId)
            ->first();

        if (! $record) {
            return;
        }

        $record->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
        ]);

        $record->user?->update(['membership_tier' => 'guest']);
    }

    private function ensureStripeCustomer(User $user): string
    {
        if ($user->stripe_customer_id) {
            return $user->stripe_customer_id;
        }

        $customer = Customer::create([
            'email' => $user->email,
            'name' => $user->name,
            'metadata' => ['user_id' => (string) $user->id],
        ]);

        $user->update(['stripe_customer_id' => $customer->id]);

        return $customer->id;
    }

    private function assertValidTier(string $tier): void
    {
        if (! in_array($tier, ['member', 'atelier'], true)) {
            throw new \InvalidArgumentException('Invalid membership tier.');
        }
    }

    private function sendWelcomeEmail(User $user, string $tier): void
    {
        try {
            Mail::to($user->email)->send(new MembershipWelcomeMail($user, $tier));
        } catch (\Throwable) {
            // Non-blocking.
        }
    }
}
