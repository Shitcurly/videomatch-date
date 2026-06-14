<?php

namespace App\Console\Commands;

use App\Models\AdminRole;
use App\Models\AdminUser;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class CreateAdminUser extends Command
{
    protected $signature = 'admin:create
                            {email : Admin email address}
                            {--password= : Password (prompted if omitted)}
                            {--name= : Display name}
                            {--role=super_admin : Role slug: super_admin, moderator, trust_safety, support}';

    protected $description = 'Create a new admin console user';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->argument('email')));

        if (AdminUser::where('email', $email)->exists()) {
            $this->error("An admin with email [{$email}] already exists. Use admin:reset-password to change the password.");

            return self::FAILURE;
        }

        $roleSlug = (string) $this->option('role');
        $role = AdminRole::where('slug', $roleSlug)->first();
        if (! $role) {
            $available = AdminRole::orderBy('slug')->pluck('slug')->implode(', ');
            $this->error("Unknown role [{$roleSlug}]. Available roles: {$available}");
            $this->line('Run: php artisan db:seed --class=AdminSeeder');

            return self::FAILURE;
        }

        $password = (string) ($this->option('password') ?: $this->secret('Password'));
        if ($password === '') {
            $this->error('Password is required.');

            return self::FAILURE;
        }

        $name = (string) ($this->option('name') ?: $this->ask('Name', 'Admin User'));

        $validator = Validator::make(
            ['email' => $email, 'password' => $password, 'name' => $name],
            [
                'email' => ['required', 'email'],
                'password' => ['required', 'string', 'min:8'],
                'name' => ['required', 'string', 'max:120'],
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        $admin = AdminUser::create([
            'name' => $name,
            'email' => $email,
            'password' => $password,
            'is_active' => true,
        ]);

        $admin->roles()->sync([$role->id]);

        $this->info("Admin created: {$admin->email} (role: {$role->slug})");

        return self::SUCCESS;
    }
}
