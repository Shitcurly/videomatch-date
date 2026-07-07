<x-mail::message>
# Your sign-in code

Use this one-time code to sign in to {{ config('app.name') }}:

<x-mail::panel>
# {{ $code }}
</x-mail::panel>

This code expires in 10 minutes. If you didn't try to sign in, you can safely
ignore this email — your account is still secure.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>
