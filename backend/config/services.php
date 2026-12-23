<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'ocr' => [
        'pdftoppm' => env('PDFTOPPM_BINARY', 'pdftoppm'),
        'tesseract' => env('TESSERACT_BINARY', 'tesseract'),
        'tessdata_prefix' => env('TESSDATA_PREFIX'),
    ],

    // Semantic search. Default points at a local Ollama (ollama pull bge-m3). Off unless enabled.
    'embeddings' => [
        'enabled' => env('EMBEDDINGS_ENABLED', false),
        'base_url' => env('EMBEDDINGS_BASE_URL', 'http://localhost:11434/v1'),
        'model' => env('EMBEDDINGS_MODEL', 'bge-m3'),
        'key' => env('EMBEDDINGS_API_KEY'),
        'timeout' => env('EMBEDDINGS_TIMEOUT', 60),
        'min_similarity' => env('EMBEDDINGS_MIN_SIMILARITY', 0.42),
    ],

    'openai' => [
        'key' => env('OPENAI_API_KEY'),
        'model' => env('OPENAI_MODEL', 'gpt-4o-mini'),
        'base_url' => env('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
    ],

];
