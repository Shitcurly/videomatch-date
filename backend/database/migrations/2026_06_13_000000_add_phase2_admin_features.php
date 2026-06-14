<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admin_users', function (Blueprint $table): void {
            $table->text('totp_secret')->nullable()->after('password');
            $table->boolean('totp_enabled')->default(false)->after('totp_secret');
        });

        Schema::table('user_profiles', function (Blueprint $table): void {
            $table->string('avatar_review_status', 20)->default('approved')->after('avatar_path');
            $table->index('avatar_review_status');
        });

        Schema::table('intro_reels', function (Blueprint $table): void {
            $table->string('moderation_status', 20)->default('approved')->after('status');
            $table->index('moderation_status');
        });

        Schema::table('messages', function (Blueprint $table): void {
            $table->string('attachment_review_status', 20)->nullable()->after('attachment_size');
            $table->index('attachment_review_status');
        });

        Schema::create('account_appeals', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('reason');
            $table->string('status', 20)->default('open'); // open, approved, denied
            $table->text('admin_notes')->nullable();
            $table->foreignId('reviewed_by_admin_id')->nullable()->constrained('admin_users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('account_appeals');

        Schema::table('messages', function (Blueprint $table): void {
            $table->dropIndex(['attachment_review_status']);
            $table->dropColumn('attachment_review_status');
        });

        Schema::table('intro_reels', function (Blueprint $table): void {
            $table->dropIndex(['moderation_status']);
            $table->dropColumn('moderation_status');
        });

        Schema::table('user_profiles', function (Blueprint $table): void {
            $table->dropIndex(['avatar_review_status']);
            $table->dropColumn('avatar_review_status');
        });

        Schema::table('admin_users', function (Blueprint $table): void {
            $table->dropColumn(['totp_secret', 'totp_enabled']);
        });
    }
};
