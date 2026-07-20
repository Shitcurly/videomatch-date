<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BookingReceiptMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Booking $booking) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your VideoMatch themed event booking is confirmed',
        );
    }

    public function content(): Content
    {
        $booking = $this->booking->loadMissing(['occurrence.themedEvent', 'user']);
        $themedEvent = $booking->occurrence?->themedEvent;
        $occurrence = $booking->occurrence;

        return new Content(
            markdown: 'emails.booking-receipt',
            with: [
                'themedEventTitle' => $themedEvent?->title ?? 'Themed event',
                'startsAtLabel' => $occurrence
                    ? $occurrence->starts_at->timezone($themedEvent?->timezone ?? 'UTC')->format('l, M j · g:i A T')
                    : null,
                'amountFormatted' => '$'.number_format($booking->amount_cents / 100, 2),
                'cardDisplay' => $booking->card_last4
                    ? trim(ucfirst((string) $booking->card_brand)).' •••• '.$booking->card_last4
                    : null,
                'bookingsUrl' => rtrim(config('videomatch.frontend_url'), '/').'/bookings',
            ],
        );
    }
}
