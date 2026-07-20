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

    /** Fetch a generous pool before applying the mutual (reverse) preference checks in PHP. */
    private const CANDIDATE_POOL = 60;

    public function todayFor(User $user): Collection
    {
        if ($user->isDiscoverRestricted()) {
            return collect();
        }

        $profile = $user->profile;
        $seeking = array_values(array_filter((array) ($profile?->seeking_genders ?? [])));
        $viewerAge = $profile?->age();
        $viewerGender = $profile?->gender;

        $actedIds = DiscoverSignal::where('actor_id', $user->id)->pluck('target_id');
        $matchedIds = $this->matchedUserIds($user->id);
        $hiddenIds = $this->safety->hiddenUserIds($user->id);

        // People who already expressed interest in the viewer — surfaced first so
        // the scarce daily slots go to the highest-likelihood connections.
        $admirerIds = DiscoverSignal::where('target_id', $user->id)
            ->where('action', 'curious')
            ->pluck('actor_id')
            ->flip();

        // Use a deterministic daily seed so that the same set of candidates is
        // returned on every request for this user today. Without this, refreshing
        // the page (especially for new members with no signals) would surface a
        // different random pool each time — effectively letting them browse the
        // entire user base instead of being limited to today's introductions.
        $dailySeed = crc32($user->id.'-'.now()->toDateString());

        $candidates = User::query()
            ->where('id', '!=', $user->id)
            ->where(function ($q): void {
                $q->whereNull('status')->orWhere('status', 'active');
            })
            ->whereHas('profile', function ($q) use ($seeking, $profile): void {
                $q->where('completion_percent', '>=', 40);

                // Forward gender preference: only show genders the viewer wants to see.
                if (! empty($seeking)) {
                    $q->whereIn('gender', $seeking);
                }

                // Forward age preference. Soft — candidates with no birth date still appear.
                if ($profile?->pref_age_min !== null) {
                    $latestBirth = now()->subYears($profile->pref_age_min)->endOfDay();
                    $q->where(fn ($w) => $w->whereNull('birth_date')->orWhere('birth_date', '<=', $latestBirth));
                }
                if ($profile?->pref_age_max !== null) {
                    $earliestBirth = now()->subYears($profile->pref_age_max + 1);
                    $q->where(fn ($w) => $w->whereNull('birth_date')->orWhere('birth_date', '>', $earliestBirth));
                }
            })
            ->whereNotIn('id', $actedIds)
            ->whereNotIn('id', $matchedIds)
            ->whereNotIn('id', $hiddenIds)
            ->with(['profile', 'introReel', 'photos'])
            ->orderByRaw('RAND(?)', [$dailySeed])
            ->limit(self::CANDIDATE_POOL)
            ->get()
            ->filter(fn (User $candidate) => $this->wantsBack($candidate, $viewerGender, $viewerAge))
            ->sortByDesc(fn (User $candidate) => $this->rankScore($user, $candidate, $admirerIds))
            ->take(self::DAILY_LIMIT)
            ->values();

        return $candidates->map(fn (User $candidate) => [
            'user' => $candidate,
            'reasons' => $this->reasonsFor($user, $candidate),
        ]);
    }

    /**
     * Reverse preference check: would this candidate want to see the viewer?
     * A candidate with no stated preference is open to everyone.
     */
    private function wantsBack(User $candidate, ?string $viewerGender, ?int $viewerAge): bool
    {
        $profile = $candidate->profile;

        $candSeeking = array_values(array_filter((array) ($profile?->seeking_genders ?? [])));
        if (! empty($candSeeking)) {
            if ($viewerGender === null || ! in_array($viewerGender, $candSeeking, true)) {
                return false;
            }
        }

        // Only enforce the candidate's age preference when the viewer's age is known.
        if ($viewerAge !== null && $profile) {
            if ($profile->pref_age_min !== null && $viewerAge < $profile->pref_age_min) {
                return false;
            }
            if ($profile->pref_age_max !== null && $viewerAge > $profile->pref_age_max) {
                return false;
            }
        }

        return true;
    }

    /**
     * Compatibility score used to order the daily deck. Higher surfaces first;
     * random pool order breaks ties so the feed still feels fresh.
     *
     * @param  \Illuminate\Support\Collection<int, int>  $admirerIds  actor_id => index
     */
    private function rankScore(User $viewer, User $candidate, Collection $admirerIds): int
    {
        $score = 0;

        // Already interested in you — by far the strongest signal.
        if ($admirerIds->has($candidate->id)) {
            $score += 100;
        }

        if ($viewer->country_code && $viewer->country_code === $candidate->country_code) {
            $score += 10;
        }

        if ($viewer->ethnicity_slug && $viewer->ethnicity_slug === $candidate->ethnicity_slug) {
            $score += 10;
        }

        $profile = $candidate->profile;

        // Shared relationship intent.
        $viewerLooking = $viewer->profile?->personality['looking_for'] ?? null;
        $candidateLooking = $profile?->personality['looking_for'] ?? null;
        if ($viewerLooking && $viewerLooking === $candidateLooking) {
            $score += 15;
        }

        // Reward complete, effortful profiles (0–10).
        $score += (int) round(($profile?->completion_percent ?? 0) / 10);

        // A ready intro reel is the core of the experience.
        if ($candidate->introReel?->status === 'ready') {
            $score += 10;
        }

        return $score;
    }

    /**
     * People who expressed interest ("curious") in the viewer that they haven't yet
     * acted on and aren't already matched with. This is the "Likes You" list.
     */
    public function admirersFor(User $user): Collection
    {
        if ($user->isDiscoverRestricted()) {
            return collect();
        }

        $excluded = array_unique(array_merge(
            $this->matchedUserIds($user->id),
            $this->safety->hiddenUserIds($user->id),
            DiscoverSignal::where('actor_id', $user->id)->pluck('target_id')->all(),
        ));

        $admirerIds = DiscoverSignal::where('target_id', $user->id)
            ->where('action', 'curious')
            ->pluck('actor_id')
            ->reject(fn ($id) => in_array($id, $excluded, true))
            ->unique()
            ->values();

        if ($admirerIds->isEmpty()) {
            return collect();
        }

        return User::query()
            ->whereIn('id', $admirerIds)
            ->where(function ($q): void {
                $q->whereNull('status')->orWhere('status', 'active');
            })
            ->with(['profile', 'introReel', 'photos'])
            ->latest('id')
            ->get()
            ->map(fn (User $candidate) => [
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
