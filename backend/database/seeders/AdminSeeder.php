<?php

namespace Database\Seeders;

use App\Models\AdminPermission;
use App\Models\AdminRole;
use App\Models\AdminUser;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            ['slug' => 'dashboard.view', 'name' => 'View dashboard'],
            ['slug' => 'moderation.view', 'name' => 'View moderation queue'],
            ['slug' => 'moderation.update', 'name' => 'Update moderation cases'],
            ['slug' => 'messages.view', 'name' => 'View message transcripts'],
            ['slug' => 'media.view', 'name' => 'View media review queue'],
            ['slug' => 'media.update', 'name' => 'Review media content'],
            ['slug' => 'appeals.view', 'name' => 'View account appeals'],
            ['slug' => 'appeals.update', 'name' => 'Resolve account appeals'],
            ['slug' => 'users.view', 'name' => 'View users'],
            ['slug' => 'users.moderate', 'name' => 'Moderate user status'],
            ['slug' => 'audit.view', 'name' => 'View audit logs'],
            ['slug' => 'billing.view', 'name' => 'View payments and bookings'],
            ['slug' => 'billing.refund', 'name' => 'Issue payment refunds'],
            ['slug' => 'themed_events.view', 'name' => 'View themed events and rooms'],
            ['slug' => 'themed_events.update', 'name' => 'Manage themed events and rooms'],
            ['slug' => 'support.view', 'name' => 'View support tickets'],
            ['slug' => 'support.update', 'name' => 'Manage support tickets'],
            ['slug' => 'ai_moderation.view', 'name' => 'View AI moderation queue'],
            ['slug' => 'ai_moderation.update', 'name' => 'Review AI moderation flags'],
            ['slug' => 'fraud.view', 'name' => 'View fraud intelligence'],
        ];

        foreach ($permissions as $permission) {
            AdminPermission::updateOrCreate(
                ['slug' => $permission['slug']],
                ['name' => $permission['name']],
            );
        }

        $allPermissionIds = AdminPermission::pluck('id');

        $roles = [
            'super_admin' => [
                'name' => 'Super Admin',
                'permissions' => $allPermissionIds,
            ],
            'moderator' => [
                'name' => 'Moderator',
                'permissions' => AdminPermission::whereIn('slug', [
                    'dashboard.view',
                    'moderation.view',
                    'moderation.update',
                    'messages.view',
                    'media.view',
                    'media.update',
                    'users.view',
                    'ai_moderation.view',
                    'ai_moderation.update',
                ])->pluck('id'),
            ],
            'trust_safety' => [
                'name' => 'Trust & Safety',
                'permissions' => AdminPermission::whereIn('slug', [
                    'dashboard.view',
                    'moderation.view',
                    'moderation.update',
                    'messages.view',
                    'media.view',
                    'media.update',
                    'appeals.view',
                    'appeals.update',
                    'users.view',
                    'users.moderate',
                    'audit.view',
                    'billing.view',
                    'themed_events.view',
                    'themed_events.update',
                    'support.view',
                    'ai_moderation.view',
                    'ai_moderation.update',
                    'fraud.view',
                ])->pluck('id'),
            ],
            'support' => [
                'name' => 'Customer Support',
                'permissions' => AdminPermission::whereIn('slug', [
                    'dashboard.view',
                    'moderation.view',
                    'users.view',
                    'themed_events.view',
                    'support.view',
                    'support.update',
                ])->pluck('id'),
            ],
        ];

        foreach ($roles as $slug => $config) {
            $role = AdminRole::updateOrCreate(
                ['slug' => $slug],
                ['name' => $config['name']],
            );
            $role->permissions()->sync($config['permissions']);
        }

        $email = env('ADMIN_EMAIL', 'admin@videomatch.test');
        $password = env('ADMIN_PASSWORD', 'admin-password');

        $admin = AdminUser::updateOrCreate(
            ['email' => $email],
            [
                'name' => 'Platform Admin',
                'password' => Hash::make($password),
                'is_active' => true,
            ],
        );

        $superAdminRole = AdminRole::where('slug', 'super_admin')->first();
        if ($superAdminRole) {
            $admin->roles()->sync([$superAdminRole->id]);
        }
    }
}
