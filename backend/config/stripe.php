<?php

return [
    'secret' => env('STRIPE_SECRET'),
    'publishable_key' => env('STRIPE_PUBLISHABLE_KEY'),
    'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
    'currency' => env('STRIPE_CURRENCY', 'usd'),

    'membership' => [
        'member' => [
            'label' => 'Member',
            'amount_cents' => (int) env('STRIPE_MEMBER_AMOUNT_CENTS', 2900),
            'price_id' => env('STRIPE_PRICE_MEMBER'),
        ],
        'atelier' => [
            'label' => 'Atelier',
            'amount_cents' => (int) env('STRIPE_ATELIER_AMOUNT_CENTS', 7900),
            'price_id' => env('STRIPE_PRICE_ATELIER'),
        ],
    ],
];
