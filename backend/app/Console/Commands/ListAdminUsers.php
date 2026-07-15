<?php

namespace App\Console\Commands;

use App\Models\AdminUser;
use Illuminate\Console\Command;

class ListAdminUsers extends Command
{
    protected $signature = 'admin:list
                            {--role= : Filter by role slug: super_admin, moderator, trust_safety, support}
                            {--inactive : Show only deactivated admins}';

    protected $description = 'List admin console users, their roles, and activity status';

    public function handle(): int
    {
        $roleFilter = $this->option('role');

        $admins = AdminUser::query()
            ->with('roles')
            ->when($roleFilter, fn ($query) => $query->whereHas('roles', fn ($q) => $q->where('slug', $roleFilter)))
            ->when($this->option('inactive'), fn ($query) => $query->where('is_active', false))
            ->orderBy('email')
            ->get();

        if ($admins->isEmpty()) {
            $this->info('No admins found.');

            return self::SUCCESS;
        }

        $this->table(
            ['ID', 'Name', 'Email', 'Roles', 'Active', 'Last Login', 'Created'],
            $admins->map(fn (AdminUser $admin) => [
                $admin->id,
                $admin->name,
                $admin->email,
                $admin->roles->pluck('slug')->implode(', ') ?: '(none)',
                $admin->is_active ? 'yes' : 'no',
                $admin->last_login_at?->toDateTimeString() ?? 'never',
                $admin->created_at?->toDateString(),
            ]),
        );

        return self::SUCCESS;
    }
}
