<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('countries', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 2)->unique();
            $table->string('name');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('ethnicities', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('timezones', function (Blueprint $table): void {
            $table->id();
            $table->string('iana')->unique();
            $table->string('label');
            $table->string('offset');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->string('first_name')->nullable()->after('name');
            $table->string('last_name')->nullable()->after('first_name');
            $table->string('country_code', 2)->nullable()->after('email');
            $table->string('ethnicity_slug')->nullable()->after('country_code');
            $table->string('timezone')->nullable()->after('ethnicity_slug');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn(['first_name', 'last_name', 'country_code', 'ethnicity_slug', 'timezone']);
        });
        Schema::dropIfExists('timezones');
        Schema::dropIfExists('ethnicities');
        Schema::dropIfExists('countries');
    }
};
