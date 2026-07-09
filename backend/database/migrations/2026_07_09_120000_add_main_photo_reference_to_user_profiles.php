<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Speeds up the admin review queue, which filters user_photos by status.
        Schema::table('user_photos', function (Blueprint $table): void {
            $table->index('review_status');
        });

        // Canonical reference to the user's main photo. The DB nulls this out
        // automatically if the referenced photo row is deleted, so the avatar can
        // never dangle. avatar_path/avatar_review_status remain as a derived cache
        // kept in lock-step by PhotoService.
        Schema::table('user_profiles', function (Blueprint $table): void {
            $table->foreignId('main_photo_id')
                ->nullable()
                ->after('avatar_path')
                ->constrained('user_photos')
                ->nullOnDelete();
        });

        // Backfill: point every profile at its current primary (or first) photo.
        DB::table('user_profiles')->orderBy('id')->each(function ($profile): void {
            $photo = DB::table('user_photos')
                ->where('user_id', $profile->user_id)
                ->orderByDesc('is_primary')
                ->orderBy('position')
                ->first();

            if ($photo) {
                DB::table('user_profiles')
                    ->where('id', $profile->id)
                    ->update(['main_photo_id' => $photo->id]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('user_profiles', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('main_photo_id');
        });

        Schema::table('user_photos', function (Blueprint $table): void {
            $table->dropIndex(['review_status']);
        });
    }
};
