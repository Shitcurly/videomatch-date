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
            $table->string('source', 20)->default('discover'); // discover, salon
            $table->timestamp('matched_at');
            $table->timestamps();

            $table->unique(['user_one_id', 'user_two_id']);
        });

        Schema::create('discover_signals', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('target_id')->constrained('users')->cascadeOnDelete();
            $table->string('action', 20); // curious, not_now
            $table->timestamps();

            $table->unique(['actor_id', 'target_id']);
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

        Schema::create('salon_room_interests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('salon_occurrence_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('target_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['salon_occurrence_id', 'actor_id', 'target_id']);
        });

        Schema::table('salon_occurrences', function (Blueprint $table): void {
            $table->string('meeting_url')->nullable()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('salon_occurrences', function (Blueprint $table): void {
            $table->dropColumn('meeting_url');
        });
        Schema::dropIfExists('salon_room_interests');
        Schema::dropIfExists('messages');
        Schema::dropIfExists('conversations');
        Schema::dropIfExists('discover_signals');
        Schema::dropIfExists('matches');
    }
};
