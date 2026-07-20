<x-mail::message>
# Booking confirmed

Your seat is reserved for **{{ $themedEventTitle }}**.

@if ($startsAtLabel)
**When:** {{ $startsAtLabel }}
@endif

**Amount paid:** {{ $amountFormatted }}

@if ($cardDisplay)
**Card:** {{ $cardDisplay }}
@endif

<x-mail::button :url="$bookingsUrl">
View my bookings
</x-mail::button>

See you at the themed event.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>
