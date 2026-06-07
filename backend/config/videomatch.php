<?php

return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'admin_api_key' => env('ADMIN_API_KEY'),
    'meet_link_default_ttl_hours' => (int) env('MEET_LINK_DEFAULT_TTL_HOURS', 24),
];
