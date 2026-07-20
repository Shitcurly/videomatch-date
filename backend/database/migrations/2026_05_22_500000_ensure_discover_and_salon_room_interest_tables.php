<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Repairs local DBs where migration 300000 was recorded as run before
 * discover_signals / themed_event_room_interests were added to that migration file.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('discover_signals')) {
            Schema::create('discover_signals', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('target_id')->constrained('users')->cascadeOnDelete();
                $table->string('action', 20);
                $table->timestamps();

                $table->unique(['actor_id', 'target_id']);
            });
        }

        if (! Schema::hasTable('themed_event_room_interests')) {
            Schema::create('themed_event_room_interests', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('themed_event_occurrence_id')->constrained()->cascadeOnDelete();
                $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('target_id')->constrained('users')->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['themed_event_occurrence_id', 'actor_id', 'target_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('themed_event_room_interests');
        Schema::dropIfExists('discover_signals');
    }
};
