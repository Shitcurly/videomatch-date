<?php

namespace App\Services;

use App\Mail\BookingReceiptMail;
use App\Models\Booking;
use App\Models\ThemedEventOccurrence;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Stripe\PaymentIntent;
use Stripe\Stripe;

class StripeCheckoutService
{
    public function isConfigured(): bool
    {
        return ! empty(config('stripe.secret'));
    }

    public function createPaymentIntent(Booking $booking, User $user, ThemedEventOccurrence $occurrence): PaymentIntent
    {
        Stripe::setApiKey(config('stripe.secret'));

        $intent = PaymentIntent::create([
            'amount' => $booking->amount_cents,
            'currency' => $booking->currency,
            'payment_method_types' => ['card'],
            'receipt_email' => $user->email,
            'description' => $occurrence->themedEvent->title.' · '.$occurrence->starts_at->timezone($occurrence->themedEvent->timezone)->format('M j, Y g:i A T'),
            'metadata' => [
                'booking_id' => (string) $booking->id,
                'user_id' => (string) $user->id,
                'occurrence_id' => (string) $occurrence->id,
            ],
        ]);

        $booking->update(['stripe_payment_intent_id' => $intent->id]);

        return $intent;
    }

    /** @return array{brand: ?string, last4: ?string, exp_month: ?int, exp_year: ?int} */
    public function extractCardDetails(PaymentIntent $intent): array
    {
        Stripe::setApiKey(config('stripe.secret'));

        $intent = PaymentIntent::retrieve([
            'id' => $intent->id,
            'expand' => ['payment_method'],
        ]);

        $card = $intent->payment_method?->card ?? null;

        if (! $card) {
            return ['brand' => null, 'last4' => null, 'exp_month' => null, 'exp_year' => null];
        }

        return [
            'brand' => $card->brand,
            'last4' => $card->last4,
            'exp_month' => $card->exp_month,
            'exp_year' => $card->exp_year,
        ];
    }

    /** @param array{brand?: ?string, last4?: ?string, exp_month?: ?int, exp_year?: ?int} $cardDetails */
    public function markBookingPaid(Booking $booking, ?string $paymentIntentId = null, array $cardDetails = []): bool
    {
        $wasPaid = $booking->status === 'paid';

        $result = DB::transaction(function () use ($booking, $paymentIntentId, $cardDetails) {
            $locked = Booking::query()->lockForUpdate()->find($booking->id);
            if (! $locked || $locked->status === 'paid') {
                return true;
            }

            $occurrence = ThemedEventOccurrence::query()
                ->lockForUpdate()
                ->find($locked->themed_event_occurrence_id);

            if (! $occurrence || $occurrence->seatsAvailable() <= 0) {
                if ($paymentIntentId && $this->isConfigured()) {
                    $this->refundPaymentIntent($paymentIntentId);
                }

                $locked->update(['status' => 'cancelled']);

                return false;
            }

            $locked->update([
                'status' => 'paid',
                'stripe_payment_intent_id' => $paymentIntentId,
                'card_brand' => $cardDetails['brand'] ?? null,
                'card_last4' => $cardDetails['last4'] ?? null,
                'card_exp_month' => $cardDetails['exp_month'] ?? null,
                'card_exp_year' => $cardDetails['exp_year'] ?? null,
                'paid_at' => now(),
            ]);

            $occurrence->increment('seats_booked');

            if ($occurrence->fresh()->seatsAvailable() <= 0) {
                $occurrence->update(['status' => 'full']);
            }

            return true;
        });

        $booking->refresh();

        if ($result && ! $wasPaid && $booking->status === 'paid') {
            $this->sendBookingReceipt($booking);
        }

        return $result;
    }

    private function sendBookingReceipt(Booking $booking): void
    {
        try {
            $booking->loadMissing(['user', 'occurrence.themedEvent']);
            if ($booking->user?->email) {
                Mail::to($booking->user->email)->send(new BookingReceiptMail($booking));
            }
        } catch (\Throwable) {
            // Non-blocking.
        }
    }

    public function releaseSeatForRefund(Booking $booking): void
    {
        if ($booking->status !== 'paid') {
            return;
        }

        DB::transaction(function () use ($booking) {
            $occurrence = ThemedEventOccurrence::query()
                ->lockForUpdate()
                ->find($booking->themed_event_occurrence_id);

            if (! $occurrence) {
                return;
            }

            if ($occurrence->seats_booked > 0) {
                $occurrence->decrement('seats_booked');
            }

            if ($occurrence->status === 'full' && $occurrence->seatsAvailable() > 0) {
                $occurrence->update(['status' => 'scheduled']);
            }
        });
    }

    public function refundPayment(Booking $booking): void
    {
        if (! $booking->stripe_payment_intent_id) {
            return;
        }

        $this->refundPaymentIntent($booking->stripe_payment_intent_id);
    }

    private function refundPaymentIntent(string $paymentIntentId): void
    {
        Stripe::setApiKey(config('stripe.secret'));

        \Stripe\Refund::create([
            'payment_intent' => $paymentIntentId,
        ]);
    }
}
