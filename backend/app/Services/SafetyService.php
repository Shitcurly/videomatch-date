<?php

namespace App\Services;

use App\Models\SafetyReport;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Support\Facades\DB;

class SafetyService
{
    /**
     * Block a user. Idempotent — re-blocking is a no-op.
     */
    public function block(User $blocker, int $blockedId): UserBlock
    {
        return UserBlock::firstOrCreate([
            'blocker_id' => $blocker->id,
            'blocked_id' => $blockedId,
        ]);
    }

    public function unblock(User $blocker, int $blockedId): void
    {
        UserBlock::where('blocker_id', $blocker->id)
            ->where('blocked_id', $blockedId)
            ->delete();
    }

    public function blockedByMe(User $blocker, int $blockedId): bool
    {
        return UserBlock::query()
            ->where('blocker_id', $blocker->id)
            ->where('blocked_id', $blockedId)
            ->exists();
    }

    public function hasBlockedMe(int $blockerId, User $user): bool
    {
        return UserBlock::query()
            ->where('blocker_id', $blockerId)
            ->where('blocked_id', $user->id)
            ->exists();
    }

    /**
     * True if either user has blocked the other (block is bidirectional in effect).
     */
    public function isBlockedBetween(int $userA, int $userB): bool
    {
        return UserBlock::query()
            ->where(function ($q) use ($userA, $userB): void {
                $q->where('blocker_id', $userA)->where('blocked_id', $userB);
            })
            ->orWhere(function ($q) use ($userA, $userB): void {
                $q->where('blocker_id', $userB)->where('blocked_id', $userA);
            })
            ->exists();
    }

    /**
     * All user IDs that should be hidden from $userId (people they blocked
     * and people who blocked them).
     *
     * @return array<int, int>
     */
    public function hiddenUserIds(int $userId): array
    {
        return UserBlock::query()
            ->where('blocker_id', $userId)
            ->orWhere('blocked_id', $userId)
            ->get()
            ->map(fn (UserBlock $b) => $b->blocker_id === $userId ? $b->blocked_id : $b->blocker_id)
            ->unique()
            ->values()
            ->all();
    }

    public function report(
        User $reporter,
        int $reportedId,
        string $reason,
        ?string $details = null,
        ?int $conversationId = null,
    ): SafetyReport {
        return DB::transaction(function () use ($reporter, $reportedId, $reason, $details, $conversationId) {
            $report = SafetyReport::create([
                'reporter_id' => $reporter->id,
                'reported_id' => $reportedId,
                'conversation_id' => $conversationId,
                'reason' => $reason,
                'details' => $details,
                'status' => 'open',
                'priority' => $this->priorityForReason($reason),
            ]);

            app(ModerationCaseService::class)->createFromReport($report);

            // Reporting implies the reporter no longer wants contact.
            $this->block($reporter, $reportedId);

            return $report;
        });
    }

    private function priorityForReason(string $reason): string
    {
        return match ($reason) {
            'harassment', 'underage', 'threats' => 'P0',
            'scam', 'fake_profile' => 'P1',
            default => 'P2',
        };
    }
}
