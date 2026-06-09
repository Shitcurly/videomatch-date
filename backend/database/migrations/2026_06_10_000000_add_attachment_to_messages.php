<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('messages', function (Blueprint $table): void {
            $table->string('attachment_path')->nullable()->after('type');
            $table->string('attachment_mime', 100)->nullable()->after('attachment_path');
            $table->string('attachment_name')->nullable()->after('attachment_mime');
            $table->unsignedInteger('attachment_size')->nullable()->after('attachment_name');
        });
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table): void {
            $table->dropColumn([
                'attachment_path',
                'attachment_mime',
                'attachment_name',
                'attachment_size',
            ]);
        });
    }
};
