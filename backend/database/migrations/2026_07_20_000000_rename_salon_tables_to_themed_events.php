<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Renames the legacy "salon" schema to "themed_event" for databases that were
 * migrated before the rename. Every step is guarded, so this is a safe no-op on
 * fresh installs (where the create migrations already use the new names).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('salons') && ! Schema::hasTable('themed_events')) {
            Schema::rename('salons', 'themed_events');
        }

        if (Schema::hasTable('salon_occurrences')) {
            if (Schema::hasColumn('salon_occurrences', 'salon_id')) {
                Schema::table('salon_occurrences', function (Blueprint $table): void {
                    $table->renameColumn('salon_id', 'themed_event_id');
                });
            }
            if (! Schema::hasTable('themed_event_occurrences')) {
                Schema::rename('salon_occurrences', 'themed_event_occurrences');
            }
        }

        if (Schema::hasTable('bookings') && Schema::hasColumn('bookings', 'salon_occurrence_id')) {
            Schema::table('bookings', function (Blueprint $table): void {
                $table->renameColumn('salon_occurrence_id', 'themed_event_occurrence_id');
            });
        }

        if (Schema::hasTable('salon_room_interests')) {
            if (Schema::hasColumn('salon_room_interests', 'salon_occurrence_id')) {
                Schema::table('salon_room_interests', function (Blueprint $table): void {
                    $table->renameColumn('salon_occurrence_id', 'themed_event_occurrence_id');
                });
            }
            if (! Schema::hasTable('themed_event_room_interests')) {
                Schema::rename('salon_room_interests', 'themed_event_room_interests');
            }
        }

        // Match provenance value follows the concept rename.
        if (Schema::hasTable('matches') && Schema::hasColumn('matches', 'source')) {
            DB::table('matches')->where('source', 'salon')->update(['source' => 'themed_event']);
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('matches') && Schema::hasColumn('matches', 'source')) {
            DB::table('matches')->where('source', 'themed_event')->update(['source' => 'salon']);
        }

        if (Schema::hasTable('themed_event_room_interests')) {
            if (! Schema::hasTable('salon_room_interests')) {
                Schema::rename('themed_event_room_interests', 'salon_room_interests');
            }
            if (Schema::hasColumn('salon_room_interests', 'themed_event_occurrence_id')) {
                Schema::table('salon_room_interests', function (Blueprint $table): void {
                    $table->renameColumn('themed_event_occurrence_id', 'salon_occurrence_id');
                });
            }
        }

        if (Schema::hasTable('bookings') && Schema::hasColumn('bookings', 'themed_event_occurrence_id')) {
            Schema::table('bookings', function (Blueprint $table): void {
                $table->renameColumn('themed_event_occurrence_id', 'salon_occurrence_id');
            });
        }

        if (Schema::hasTable('themed_event_occurrences')) {
            if (! Schema::hasTable('salon_occurrences')) {
                Schema::rename('themed_event_occurrences', 'salon_occurrences');
            }
            if (Schema::hasColumn('salon_occurrences', 'themed_event_id')) {
                Schema::table('salon_occurrences', function (Blueprint $table): void {
                    $table->renameColumn('themed_event_id', 'salon_id');
                });
            }
        }

        if (Schema::hasTable('themed_events') && ! Schema::hasTable('salons')) {
            Schema::rename('themed_events', 'salons');
        }
    }
};
