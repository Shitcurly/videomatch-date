<?php

return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'admin_api_key' => env('ADMIN_API_KEY'),
    'meet_link_default_ttl_hours' => (int) env('MEET_LINK_DEFAULT_TTL_HOURS', 24),

    // When true, authenticated users with an unverified email are blocked from
    // app routes (except the verification endpoints) until they verify. Keep
    // this off until a real mailer is configured so existing accounts aren't
    // locked out.
    'require_email_verification' => (bool) env('REQUIRE_EMAIL_VERIFICATION', false),

    // Minutes after sending that a user may edit their own text message.
    'message_edit_window_minutes' => (int) env('MESSAGE_EDIT_WINDOW_MINUTES', 15),
];
