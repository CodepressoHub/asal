<?php

/*
 * Only the Asal frontend may call the API from a browser. Set FRONTEND_URL to its
 * origin. In local development any localhost port is also allowed, because Vite
 * picks the next free one.
 */
return [
    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => [rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/')],

    'allowed_origins_patterns' => env('APP_ENV') === 'local'
        ? ['#^http://(localhost|127\.0\.0\.1)(:\d+)?$#']
        : [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,
];
