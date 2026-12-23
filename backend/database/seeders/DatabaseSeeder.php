<?php

namespace Database\Seeders;

use App\Models\Organisation;
use App\Models\User;
use App\Services\StarterDocuments;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database for development and demos: a demo
     * organisation, two demo accounts and the five sample documents
     * (idempotent, safe to re-run).
     *
     * Does nothing in production. There, the first admin signs up through the
     * app (which creates their organisation) and can add the sample documents
     * with the "Add sample data" button.
     */
    public function run(): void
    {
        if (app()->environment('production') && ! config('demo.enabled')) {
            $this->command?->info('Production: demo accounts and sample data are not seeded.');

            return;
        }

        // Reuse the organisation an existing demo admin already belongs to, so re-seeding never strands their data.
        $organisation = User::where('email', 'admin@asal.test')->first()?->organisation
            ?? Organisation::updateOrCreate(['slug' => 'demo-agency'], ['name' => 'Demo Agency', 'plan' => 'team']);

        $admin = User::updateOrCreate(['email' => 'admin@asal.test'], [
            'organisation_id' => $organisation->id,
            'name' => 'Asal Admin',
            'role' => 'admin',
            'password' => Hash::make('password'),
        ]);

        User::updateOrCreate(['email' => 'user@asal.test'], [
            'organisation_id' => $organisation->id,
            'name' => 'Demo User',
            'role' => 'user',
            'password' => Hash::make('password'),
        ]);

        app(StarterDocuments::class)->addTo($organisation, $admin);
    }
}
