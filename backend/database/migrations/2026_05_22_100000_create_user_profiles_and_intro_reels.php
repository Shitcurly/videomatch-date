<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_profiles', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('avatar_path')->nullable();
            $table->string('headline', 160)->nullable();
            $table->text('bio')->nullable();
            $table->date('birth_date')->nullable();
            $table->string('gender', 32)->nullable();
            $table->json('appearance')->nullable();
            $table->json('education')->nullable();
            $table->json('personality')->nullable();
            $table->json('skills')->nullable();
            $table->unsignedTinyInteger('completion_percent')->default(0);
            $table->timestamps();
        });

        Schema::create('intro_reels', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('source', 20)->default('upload'); // upload, youtube, vimeo
            $table->string('file_path')->nullable();
            $table->string('external_url')->nullable();
            $table->string('thumbnail_path')->nullable();
            $table->unsignedSmallInteger('duration_seconds')->nullable();
            $table->string('status', 20)->default('pending'); // pending, ready, failed
            $table->text('status_message')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('intro_reels');
        Schema::dropIfExists('user_profiles');
    }
};
