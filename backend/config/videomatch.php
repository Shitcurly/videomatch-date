<?php

return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'admin_api_key' => env('ADMIN_API_KEY'),

    // Require every admin to have TOTP two-factor enabled before they can use
    // any permission-gated console action. Admins without MFA can still reach
    // the MFA setup endpoints to enroll. Keep on in production.
    'admin_mfa_required' => (bool) env('ADMIN_MFA_REQUIRED', true),

    // Permissions the static X-Admin-Key header is allowed to exercise. The key
    // is an unattended service credential (no MFA, no per-person attribution),
    // so it is scoped to themed event automation only — it must NOT reach billing,
    // user moderation, message transcripts, appeals, or support. Grant broader
    // access by creating a real AdminUser with a bearer token instead.
    'admin_api_key_permissions' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('ADMIN_API_KEY_PERMISSIONS', 'themed_events.view,themed_events.update')),
    ))),

    'meet_link_default_ttl_hours' => (int) env('MEET_LINK_DEFAULT_TTL_HOURS', 24),

    // When true, authenticated users with an unverified email are blocked from
    // app routes (except the verification endpoints) until they verify. Keep
    // this off until a real mailer is configured so existing accounts aren't
    // locked out.
    'require_email_verification' => (bool) env('REQUIRE_EMAIL_VERIFICATION', false),

    // Minutes after sending that a user may edit their own text message.
    'message_edit_window_minutes' => (int) env('MESSAGE_EDIT_WINDOW_MINUTES', 15),

    // Pre-moderation for user-uploaded media (avatars, intro reels, chat
    // images). When true, freshly uploaded media stays hidden from *other*
    // users until an admin approves it in the media review queue; uploaders
    // always see their own pending media. Rejected media is hidden regardless.
    //
    // Default false to preserve the current low-friction flow (media visible on
    // upload, taken down on rejection). Enable in production once the media
    // review queue is staffed — there is no automated classifier, so with this
    // on and no reviewers, newly uploaded media will not appear to anyone.
    'media_premoderation' => (bool) env('MEDIA_PREMODERATION', false),
];
