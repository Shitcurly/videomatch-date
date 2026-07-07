<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie', 'broadcasting/auth'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_filter([
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        env('FRONTEND_URL'),
    ]),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    // Allow the browser to send/receive the httpOnly auth cookie. The SPA
    // normally reaches the API same-origin (via a proxy), but this keeps direct
    // credentialed cross-origin requests working too.
    'supports_credentials' => true,
];
