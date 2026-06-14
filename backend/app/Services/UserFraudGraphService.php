<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserLoginEvent;
use Illuminate\Support\Collection;

class UserFraudGraphService
{
    /**
     * @return array<int, array{user_id: int, name: string, email: string, shared_ips: string[], link_strength: int}>
     */
    public function linkedAccountsFor(User $user): array
    {
        $ips = UserLoginEvent::query()
            ->where('user_id', $user->id)
            ->whereNotNull('ip_address')
            ->distinct()
            ->pluck('ip_address')
            ->filter()
            ->values();

        if ($ips->isEmpty()) {
            return [];
        }

        $events = UserLoginEvent::query()
            ->whereIn('ip_address', $ips)
            ->where('user_id', '!=', $user->id)
            ->with('user:id,name,email,status')
            ->orderByDesc('logged_in_at')
            ->get();

        return $events
            ->groupBy('user_id')
            ->map(function (Collection $group) {
                $linkedUser = $group->first()->user;
                if (! $linkedUser) {
                    return null;
                }

                $sharedIps = $group->pluck('ip_address')->unique()->values()->all();

                return [
                    'user_id' => $linkedUser->id,
                    'name' => $linkedUser->name,
                    'email' => $linkedUser->email,
                    'status' => $linkedUser->status ?? 'active',
                    'shared_ips' => $sharedIps,
                    'link_strength' => count($sharedIps),
                    'last_seen_at' => $group->first()->logged_in_at?->toIso8601String(),
                ];
            })
            ->filter()
            ->sortByDesc('link_strength')
            ->values()
            ->all();
    }

    /**
     * @return array<int, array{ip_address: string, user_count: int, users: array<int, array{id: int, name: string, email: string}>}>
     */
    public function ipClusters(int $minUsers = 2, int $limit = 50): array
    {
        $rows = UserLoginEvent::query()
            ->selectRaw('ip_address, COUNT(DISTINCT user_id) as user_count')
            ->whereNotNull('ip_address')
            ->groupBy('ip_address')
            ->having('user_count', '>=', $minUsers)
            ->orderByDesc('user_count')
            ->limit($limit)
            ->get();

        return $rows->map(function ($row) {
            $users = UserLoginEvent::query()
                ->where('ip_address', $row->ip_address)
                ->with('user:id,name,email')
                ->get()
                ->pluck('user')
                ->filter()
                ->unique('id')
                ->map(fn (User $u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'email' => $u->email,
                ])
                ->values()
                ->all();

            return [
                'ip_address' => $row->ip_address,
                'user_count' => (int) $row->user_count,
                'users' => $users,
            ];
        })->all();
    }
}
