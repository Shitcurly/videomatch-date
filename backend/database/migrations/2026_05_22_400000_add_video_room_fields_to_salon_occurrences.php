<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('themed_event_occurrences', function (Blueprint $table): void {
            $table->string('video_provider', 20)->nullable()->after('meeting_url');
            $table->string('video_room_name')->nullable()->after('video_provider');
        });
    }

    public function down(): void
    {
        Schema::table('themed_event_occurrences', function (Blueprint $table): void {
            $table->dropColumn(['video_provider', 'video_room_name']);
        });
    }
};
