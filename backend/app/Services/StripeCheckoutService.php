<?php

namespace App\Services;

use App\Mail\BookingReceiptMail;
use App\Models\Booking;
use App\Models\SalonOccurrence;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Stripe\Checkout\Session;
use Stripe\Stripe;

class StripeCheckoutService
{
    public function isConfigured(): bool
    {
        return ! empty(config('stripe.secret'));
    }

    public function createCheckoutSession(Booking $booking, User $user, SalonOccurrence $occurrence): string
    {
        Stripe::setApiKey(config('stripe.secret'));

        $salon = $occurrence->salon;
        $frontend = rtrim(config('videomatch.frontend_url'), '/');

        $session = Session::create([
            'mode' => 'payment',
            'customer_email' => $user->email,
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => $booking->currency,
                    'unit_amount' => $booking->amount_cents,
                    'product_data' => [
                        'name' => $salon->title,
                        'description' => 'Salon · '.$occurrence->starts_at->timezone($salon->timezone)->format('M j, Y g:i A T'),
                    ],
                ],
            ]],
            'success_url' => $frontend.'/bookings/success?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => $frontend.'/bookings/cancel?booking_id='.$booking->id,
            'metadata' => [
                'booking_id' => (string) $booking->id,
                'user_id' => (string) $user->id,
                'occurrence_id' => (string) $occurrence->id,
            ],
        ]);

        $booking->update(['stripe_checkout_session_id' => $session->id]);

        return $session->url;
    }

    public function markBookingPaid(Booking $booking, ?string $paymentIntentId = null): bool
    {
        $wasPaid = $booking->status === 'paid';

        $result = DB::transaction(function () use ($booking, $paymentIntentId) {
            $locked = Booking::query()->lockForUpdate()->find($booking->id);
            if (! $locked || $locked->status === 'paid') {
                return true;
            }

            $occurrence = SalonOccurrence::query()
                ->lockForUpdate()
                ->find($locked->salon_occurrence_id);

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
            $booking->loadMissing(['user', 'occurrence.salon']);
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
            $occurrence = SalonOccurrence::query()
                ->lockForUpdate()
                ->find($booking->salon_occurrence_id);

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
