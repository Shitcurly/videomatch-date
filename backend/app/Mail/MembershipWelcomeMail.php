<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MembershipWelcomeMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public string $tier,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Welcome to VideoMatch '.ucfirst($this->tier),
        );
    }

    public function content(): Content
    {
        $plan = config("stripe.membership.{$this->tier}");
        $cents = (int) ($plan['amount_cents'] ?? 0);

        return new Content(
            markdown: 'emails.membership-welcome',
            with: [
                'firstName' => $this->user->first_name ?? $this->user->name,
                'tierLabel' => $plan['label'] ?? ucfirst($this->tier),
                'priceFormatted' => '$'.number_format($cents / 100, 2).'/month',
                'membershipUrl' => rtrim(config('videomatch.frontend_url'), '/').'/settings/membership',
            ],
        );
    }
}
