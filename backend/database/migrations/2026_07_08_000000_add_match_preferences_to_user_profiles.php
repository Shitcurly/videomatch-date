<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_profiles', function (Blueprint $table): void {
            // Genders this user wants to be shown (subset of male/female/non-binary/other).
            // Null or empty == open to everyone.
            $table->json('seeking_genders')->nullable()->after('gender');
            // Preferred age range for curated introductions.
            $table->unsignedTinyInteger('pref_age_min')->nullable()->after('seeking_genders');
            $table->unsignedTinyInteger('pref_age_max')->nullable()->after('pref_age_min');
        });
    }

    public function down(): void
    {
        Schema::table('user_profiles', function (Blueprint $table): void {
            $table->dropColumn(['seeking_genders', 'pref_age_min', 'pref_age_max']);
        });
    }
};
