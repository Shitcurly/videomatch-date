<?php

namespace App\Console\Commands;

use App\Models\AdminActionLog;
use App\Models\AdminUser;
use Illuminate\Console\Command;

class DeleteAdminUser extends Command
{
    protected $signature = 'admin:delete
                            {email : Admin email address}
                            {--force : Skip the confirmation prompt}';

    protected $description = 'Permanently delete an admin console user (hard delete, no undo)';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->argument('email')));
        $admin = AdminUser::with('roles')->where('email', $email)->first();

        if (! $admin) {
            $this->error("No admin found with email [{$email}].");

            return self::FAILURE;
        }

        $roleSlugs = $admin->roles->pluck('slug');

        if ($admin->is_active && $roleSlugs->contains('super_admin')) {
            $otherActiveSuperAdmins = AdminUser::where('is_active', true)
                ->where('id', '!=', $admin->id)
                ->whereHas('roles', fn ($q) => $q->where('slug', 'super_admin'))
                ->exists();

            if (! $otherActiveSuperAdmins) {
                $this->error("Refusing to delete [{$email}] — it is the last active super_admin. Create another super_admin first (php artisan admin:create).");

                return self::FAILURE;
            }
        }

        $this->line("About to permanently delete:");
        $this->table(
            ['ID', 'Name', 'Email', 'Roles', 'Active'],
            [[$admin->id, $admin->name, $admin->email, $roleSlugs->implode(', ') ?: '(none)', $admin->is_active ? 'yes' : 'no']],
        );

        if (! $this->option('force') && ! $this->confirm('This cannot be undone. Continue?')) {
            $this->info('Aborted.');

            return self::SUCCESS;
        }

        $admin->tokens()->delete();

        AdminActionLog::create([
            'actor_type' => 'cli',
            'actor_id' => null,
            'actor_label' => 'admin:delete (' . (get_current_user() ?: 'server') . ')',
            'action' => 'admin_user.deleted',
            'resource_type' => 'admin_user',
            'resource_id' => $admin->id,
            'metadata' => [
                'email' => $admin->email,
                'name' => $admin->name,
                'roles' => $roleSlugs->all(),
            ],
            'ip_address' => null,
            'created_at' => now(),
        ]);

        $admin->delete();

        $this->info("Admin deleted: {$email}");

        return self::SUCCESS;
    }
}
