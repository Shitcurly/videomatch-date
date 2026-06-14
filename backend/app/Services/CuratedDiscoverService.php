<?php

namespace App\Services;

use App\Models\DiscoverSignal;
use App\Models\MatchModel;
use App\Models\User;
use Illuminate\Support\Collection;

class CuratedDiscoverService
{
    public const DAILY_LIMIT = 7;

    public function __construct(
        private SafetyService $safety,
    ) {}

    public function todayFor(User $user): Collection
    {
        if ($user->isDiscoverRestricted()) {
            return collect();
        }

        $actedIds = DiscoverSignal::where('actor_id', $user->id)->pluck('target_id');
        $matchedIds = $this->matchedUserIds($user->id);
        $hiddenIds = $this->safety->hiddenUserIds($user->id);

        $candidates = User::query()
            ->where('id', '!=', $user->id)
            ->where(function ($q): void {
                $q->whereNull('status')->orWhere('status', 'active');
            })
            ->whereHas('profile', fn ($q) => $q->where('completion_percent', '>=', 40))
            ->whereNotIn('id', $actedIds)
            ->whereNotIn('id', $matchedIds)
            ->whereNotIn('id', $hiddenIds)
            ->with(['profile', 'introReel'])
            ->inRandomOrder()
            ->limit(self::DAILY_LIMIT)
            ->get();

        return $candidates->map(fn (User $candidate) => [
            'user' => $candidate,
            'reasons' => $this->reasonsFor($user, $candidate),
        ]);
    }

    public function recordSignal(User $actor, User $target, string $action): ?array
    {
        if ($actor->isDiscoverRestricted() || $target->isDiscoverRestricted()) {
            return null;
        }

        DiscoverSignal::updateOrCreate(
            ['actor_id' => $actor->id, 'target_id' => $target->id],
            ['action' => $action]
        );

        if ($action !== 'curious') {
            return null;
        }

        $mutual = DiscoverSignal::where('actor_id', $target->id)
            ->where('target_id', $actor->id)
            ->where('action', 'curious')
            ->exists();

        if (! $mutual) {
            return null;
        }

        $match = app(MatchService::class)->createMatch($actor->id, $target->id, 'discover');

        return [
            'matched' => true,
            'match_id' => $match->id,
            'conversation_id' => $match->conversation?->id,
        ];
    }

    private function matchedUserIds(int $userId): array
    {
        return MatchModel::query()
            ->where(fn ($q) => $q->where('user_one_id', $userId)->orWhere('user_two_id', $userId))
            ->get()
            ->map(fn (MatchModel $m) => $m->otherUserId($userId))
            ->all();
    }

    /** @return string[] */
    private function reasonsFor(User $viewer, User $candidate): array
    {
        $reasons = [];

        if ($viewer->country_code && $viewer->country_code === $candidate->country_code) {
            $reasons[] = 'Same region';
        }

        if ($viewer->ethnicity_slug && $viewer->ethnicity_slug === $candidate->ethnicity_slug) {
            $reasons[] = 'Shared background';
        }

        $profile = $candidate->profile;
        if ($profile && $profile->completion_percent >= 70) {
            $reasons[] = 'Complete profile';
        }

        if ($candidate->introReel?->status === 'ready') {
            $reasons[] = 'Intro reel ready';
        }

        $lookingFor = $profile?->personality['looking_for'] ?? null;
        if ($lookingFor) {
            $reasons[] = 'Aligned intentions';
        }

        if (empty($reasons)) {
            $reasons[] = 'Curated for you';
        }

        return array_slice($reasons, 0, 3);
    }
}
