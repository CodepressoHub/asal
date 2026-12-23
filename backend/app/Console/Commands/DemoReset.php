<?php

namespace App\Console\Commands;

use App\Models\ChatMessage;
use App\Models\Organisation;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Console\Command;

class DemoReset extends Command
{
    protected $signature = 'asal:demo-reset';

    protected $description = 'Re-seed the demo sample data and clear the demo organisation chat history';

    public function handle(): int
    {
        $this->laravel->make(DatabaseSeeder::class)->setCommand($this)->run();

        $organisation = Organisation::where('slug', 'demo-agency')->first();
        if ($organisation) {
            ChatMessage::withTrashed()->whereIn('user_id', $organisation->users()->select('id'))->forceDelete();
        }

        $this->info('Demo data reset.');

        return self::SUCCESS;
    }
}
