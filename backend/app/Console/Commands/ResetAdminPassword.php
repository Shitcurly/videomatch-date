<?php

namespace App\Console\Commands;

use App\Models\AdminUser;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

class ResetAdminPassword extends Command
{
    protected $signature = 'admin:reset-password
                            {email : Admin email address}
                            {--password= : New password (prompted if omitted)}
                            {--revoke-tokens : Revoke all active admin API tokens}';

    protected $description = 'Reset an admin console user password';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->argument('email')));
        $admin = AdminUser::where('email', $email)->first();

        if (! $admin) {
            $this->error("No admin found with email [{$email}].");

            return self::FAILURE;
        }

        $password = (string) ($this->option('password') ?: $this->secret('New password'));
        if ($password === '') {
            $this->error('Password is required.');

            return self::FAILURE;
        }

        $validator = Validator::make(
            ['password' => $password],
            ['password' => ['required', 'string', 'min:8']],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        $admin->update(['password' => $password]);

        if ($this->option('revoke-tokens')) {
            $admin->tokens()->delete();
        }

        $this->info("Password updated for {$admin->email}.");

        return self::SUCCESS;
    }
}
