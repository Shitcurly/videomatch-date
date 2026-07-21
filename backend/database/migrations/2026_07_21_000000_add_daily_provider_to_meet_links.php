<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('meet_links', function (Blueprint $table): void {
            $table->string('provider', 20)->default('google')->after('created_by_user_id');
            $table->string('room_name', 128)->nullable()->after('provider');
            $table->string('meeting_code', 32)->nullable()->change();
            $table->unique('room_name');
        });
    }

    public function down(): void
    {
        Schema::table('meet_links', function (Blueprint $table): void {
            $table->dropUnique(['room_name']);
            $table->dropColumn(['provider', 'room_name']);
        });
    }
};
