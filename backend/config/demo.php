<?php

return [
    // Public portfolio demo: read-only sample data, guest sign-in, periodic reset.
    'enabled' => (bool) env('DEMO_MODE', false),
    'reset_hours' => max(1, (int) env('DEMO_RESET_HOURS', 6)),
    'guest_email' => 'user@asal.test',
    'questions_per_minute' => 5,
];
