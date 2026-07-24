<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasColumn('users', 'state')) {
                $table->string('state', 64)->nullable()->after('timezone');
            }
            if (! Schema::hasColumn('users', 'city')) {
                $table->string('city', 128)->nullable()->after('state');
            }
            if (! Schema::hasColumn('users', 'postal_code')) {
                $table->string('postal_code', 32)->nullable()->after('city');
            }
        });

        // Themed events already model these fields; ensure columns exist for listing filters.
        if (Schema::hasTable('themed_events')) {
            Schema::table('themed_events', function (Blueprint $table): void {
                if (! Schema::hasColumn('themed_events', 'state')) {
                    $table->string('state', 64)->nullable()->after('timezone');
                }
                if (! Schema::hasColumn('themed_events', 'city')) {
                    $table->string('city', 128)->nullable()->after('state');
                }
                if (! Schema::hasColumn('themed_events', 'postal_code')) {
                    $table->string('postal_code', 32)->nullable()->after('city');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('themed_events')) {
            Schema::table('themed_events', function (Blueprint $table): void {
                $cols = array_filter(
                    ['state', 'city', 'postal_code'],
                    fn (string $c) => Schema::hasColumn('themed_events', $c),
                );
                if ($cols !== []) {
                    $table->dropColumn($cols);
                }
            });
        }

        Schema::table('users', function (Blueprint $table): void {
            $cols = array_filter(
                ['state', 'city', 'postal_code'],
                fn (string $c) => Schema::hasColumn('users', $c),
            );
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
