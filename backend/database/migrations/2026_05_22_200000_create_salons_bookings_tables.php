<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('themed_events', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('category', 64)->nullable();
            $table->string('image_path')->nullable();
            $table->unsignedTinyInteger('day_of_week'); // 0=Sunday … 6=Saturday
            $table->time('start_time');
            $table->time('end_time');
            $table->string('timezone', 64)->default('America/New_York');
            $table->unsignedInteger('price_cents')->default(1500);
            $table->unsignedSmallInteger('capacity')->default(24);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('themed_event_occurrences', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('themed_event_id')->constrained()->cascadeOnDelete();
            // Use DATETIME for MySQL compatibility (avoids TIMESTAMP default issues).
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->unsignedSmallInteger('seats_total');
            $table->unsignedSmallInteger('seats_booked')->default(0);
            $table->string('status', 20)->default('scheduled'); // scheduled, full, cancelled
            $table->timestamps();

            $table->index(['starts_at', 'status']);
        });

        Schema::create('bookings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('themed_event_occurrence_id')->constrained()->cascadeOnDelete();
            $table->string('status', 20)->default('pending'); // pending, paid, cancelled, refunded
            $table->unsignedInteger('amount_cents');
            $table->string('currency', 3)->default('usd');
            $table->string('stripe_checkout_session_id')->nullable()->unique();
            $table->string('stripe_payment_intent_id')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'themed_event_occurrence_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
        Schema::dropIfExists('themed_event_occurrences');
        Schema::dropIfExists('themed_events');
    }
};
