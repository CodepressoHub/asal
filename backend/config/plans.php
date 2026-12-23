<?php

/*
 * Plan limits per organisation. Enforced via App\Models\Organisation::limit().
 * Payment is not integrated: a plan is set by the operator (database or seeder)
 * until a billing provider (e.g. Stripe, Billplz) is wired up to change Organisation::plan.
 */
return [
    'default' => 'free',

    'plans' => [
        'free' => ['documents' => 5, 'members' => 3, 'questions_per_month' => 100],
        'team' => ['documents' => 100, 'members' => 25, 'questions_per_month' => 5000],
        'agency' => ['documents' => 1000, 'members' => 500, 'questions_per_month' => 100000],
    ],
];
