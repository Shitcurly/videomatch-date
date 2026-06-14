<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('status', 20)->default('active')->after('timezone'); // active, suspended, banned
            $table->timestamp('suspended_until')->nullable()->after('status');
            $table->text('status_reason')->nullable()->after('suspended_until');

            $table->index('status');
        });

        Schema::table('safety_reports', function (Blueprint $table): void {
            $table->string('priority', 4)->default('P2')->after('status'); // P0, P1, P2, P3
            $table->foreignId('assigned_admin_id')->nullable()->after('priority')
                ->constrained('admin_users')->nullOnDelete();
            $table->foreignId('reviewed_by_admin_id')->nullable()->after('reviewed_at')
                ->constrained('admin_users')->nullOnDelete();
            $table->text('internal_notes')->nullable()->after('reviewed_by_admin_id');

            $table->index(['status', 'priority', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::table('safety_reports', function (Blueprint $table): void {
            $table->dropForeign(['assigned_admin_id']);
            $table->dropForeign(['reviewed_by_admin_id']);
            $table->dropColumn(['priority', 'assigned_admin_id', 'reviewed_by_admin_id', 'internal_notes']);
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex(['status']);
            $table->dropColumn(['status', 'suspended_until', 'status_reason']);
        });
    }
};
