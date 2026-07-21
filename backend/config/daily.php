<?php

return [
    'api_key' => env('DAILY_API_KEY'),
    'domain' => env('DAILY_DOMAIN'), // e.g. your-subdomain.daily.co
    'token_ttl_minutes' => (int) env('DAILY_TOKEN_TTL_MINUTES', 180),
    'conversation_token_ttl_minutes' => (int) env('DAILY_CONVERSATION_TOKEN_TTL_MINUTES', 60),
    'http_timeout_seconds' => (int) env('DAILY_HTTP_TIMEOUT_SECONDS', 5),
];
