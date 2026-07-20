<x-mail::message>
# Welcome, {{ $firstName }}

Your **{{ $tierLabel }}** membership is active.

**Plan:** {{ $priceFormatted }}

You now have access to premium themed event experiences and member benefits.

<x-mail::button :url="$membershipUrl">
Manage membership
</x-mail::button>

Thanks for supporting a trust-first community.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>
