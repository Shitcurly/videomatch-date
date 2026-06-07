<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('meet_links', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('conversation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('url', 512);
            $table->string('meeting_code', 32);
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();

            $table->index(['conversation_id', 'expires_at']);
        });

        Schema::table('messages', function (Blueprint $table): void {
            $table->foreignId('meet_link_id')
                ->nullable()
                ->after('type')
                ->constrained('meet_links')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('meet_link_id');
        });

        Schema::dropIfExists('meet_links');
    }
};
