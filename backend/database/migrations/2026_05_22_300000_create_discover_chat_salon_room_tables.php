<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('matches', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_one_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('user_two_id')->constrained('users')->cascadeOnDelete();
            $table->string('source', 20)->default('discover'); // discover, themed_event
            $table->timestamp('matched_at');
            $table->timestamps();

            // Explicit shorter index name for MySQL 64-char identifier limit.
            $table->unique(['user_one_id', 'user_two_id'], 'matches_pair_unique');
        });

        Schema::create('discover_signals', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('target_id')->constrained('users')->cascadeOnDelete();
            $table->string('action', 20); // curious, not_now
            $table->timestamps();

            // Explicit shorter index name for MySQL 64-char identifier limit.
            $table->unique(['actor_id', 'target_id'], 'discover_signals_actor_target_unique');
        });

        Schema::create('conversations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('match_id')->unique()->constrained()->cascadeOnDelete();
            $table->timestamp('last_message_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('messages', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('conversation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('body');
            $table->string('type', 20)->default('text'); // text, system, closure, starter
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['conversation_id', 'created_at']);
        });

        Schema::create('themed_event_room_interests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('themed_event_occurrence_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('target_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            // Explicit shorter index name for MySQL 64-char identifier limit.
            $table->unique(
                ['themed_event_occurrence_id', 'actor_id', 'target_id'],
                'themed_event_room_interest_unique'
            );
        });

        Schema::table('themed_event_occurrences', function (Blueprint $table): void {
            $table->string('meeting_url')->nullable()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('themed_event_occurrences', function (Blueprint $table): void {
            $table->dropColumn('meeting_url');
        });
        Schema::dropIfExists('themed_event_room_interests');
        Schema::dropIfExists('messages');
        Schema::dropIfExists('conversations');
        Schema::dropIfExists('discover_signals');
        Schema::dropIfExists('matches');
    }
};
