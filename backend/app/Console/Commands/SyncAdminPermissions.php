<?php

namespace App\Console\Commands;

use Database\Seeders\AdminSeeder;
use Illuminate\Console\Command;

class SyncAdminPermissions extends Command
{
    protected $signature = 'admin:sync-permissions';

    protected $description = 'Sync admin roles and permissions (run after upgrades)';

    public function handle(): int
    {
        $this->call('db:seed', ['--class' => AdminSeeder::class, '--force' => true]);

        $this->info('Admin roles and permissions synced. Sign out and back in if menus look stale.');

        return self::SUCCESS;
    }
}
