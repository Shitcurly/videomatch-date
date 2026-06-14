<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('moderation_cases', function (Blueprint $table): void {
            $table->id();
            $table->string('case_number', 32)->unique();
            $table->string('type', 32)->default('safety_report');
            $table->string('status', 20)->default('open');
            $table->string('priority', 4)->default('P2');
            $table->foreignId('subject_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('reporter_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('assigned_admin_id')->nullable()->constrained('admin_users')->nullOnDelete();
            $table->text('summary')->nullable();
            $table->text('internal_notes')->nullable();
            $table->timestamp('sla_due_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'priority', 'created_at']);
            $table->index('subject_user_id');
        });

        Schema::table('safety_reports', function (Blueprint $table): void {
            $table->foreignId('moderation_case_id')->nullable()->after('id')
                ->constrained('moderation_cases')->nullOnDelete();
        });

        Schema::create('user_login_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('device_name', 120)->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 512)->nullable();
            $table->timestamp('logged_in_at');

            $table->index(['user_id', 'logged_in_at']);
        });

        Schema::create('daily_kpi_snapshots', function (Blueprint $table): void {
            $table->id();
            $table->date('snapshot_date')->unique();
            $table->unsignedInteger('new_users')->default(0);
            $table->unsignedInteger('active_users')->default(0);
            $table->unsignedInteger('matches_created')->default(0);
            $table->unsignedInteger('messages_sent')->default(0);
            $table->unsignedInteger('revenue_cents')->default(0);
            $table->unsignedInteger('open_reports')->default(0);
            $table->unsignedInteger('reports_created')->default(0);
            $table->timestamps();
        });

        $this->backfillModerationCases();
    }

    private function backfillModerationCases(): void
    {
        $reports = \Illuminate\Support\Facades\DB::table('safety_reports')
            ->whereNull('moderation_case_id')
            ->orderBy('id')
            ->get();

        $yearCounts = [];

        foreach ($reports as $report) {
            $year = \Illuminate\Support\Carbon::parse($report->created_at)->format('Y');
            $yearCounts[$year] = ($yearCounts[$year] ?? 0) + 1;
            $caseNumber = sprintf('CASE-%s-%06d', $year, $yearCounts[$year]);

            $caseId = \Illuminate\Support\Facades\DB::table('moderation_cases')->insertGetId([
                'case_number' => $caseNumber,
                'type' => 'safety_report',
                'status' => match ($report->status) {
                    'open' => 'open',
                    'reviewed' => 'in_review',
                    'actioned' => 'actioned',
                    'dismissed' => 'dismissed',
                    default => 'open',
                },
                'priority' => $report->priority ?? 'P2',
                'subject_user_id' => $report->reported_id,
                'reporter_user_id' => $report->reporter_id,
                'assigned_admin_id' => $report->assigned_admin_id,
                'summary' => $report->reason,
                'internal_notes' => $report->internal_notes,
                'closed_at' => in_array($report->status, ['actioned', 'dismissed'], true)
                    ? ($report->reviewed_at ?? $report->updated_at)
                    : null,
                'created_at' => $report->created_at,
                'updated_at' => $report->updated_at,
            ]);

            \Illuminate\Support\Facades\DB::table('safety_reports')
                ->where('id', $report->id)
                ->update(['moderation_case_id' => $caseId]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_kpi_snapshots');
        Schema::dropIfExists('user_login_events');

        Schema::table('safety_reports', function (Blueprint $table): void {
            $table->dropForeign(['moderation_case_id']);
            $table->dropColumn('moderation_case_id');
        });

        Schema::dropIfExists('moderation_cases');
    }
};
