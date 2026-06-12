<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('messages', function (Blueprint $table): void {
            $table->uuid('client_message_id')->nullable()->after('conversation_id');
            $table->unique(['conversation_id', 'client_message_id'], 'messages_client_id_unique');
        });
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table): void {
            $table->dropUnique('messages_client_id_unique');
            $table->dropColumn('client_message_id');
        });
    }
};
