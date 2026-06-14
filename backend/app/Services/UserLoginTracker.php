<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserLoginEvent;
use Illuminate\Http\Request;

class UserLoginTracker
{
    public function record(User $user, ?Request $request = null): void
    {
        $request ??= request();

        UserLoginEvent::create([
            'user_id' => $user->id,
            'device_name' => $this->deviceName($request),
            'ip_address' => $request->ip(),
            'user_agent' => (string) $request->userAgent(),
            'logged_in_at' => now(),
        ]);
    }

    private function deviceName(Request $request): string
    {
        $explicit = $request->input('device_name');
        if (is_string($explicit) && trim($explicit) !== '') {
            return \Illuminate\Support\Str::limit(trim($explicit), 120, '');
        }

        $userAgent = (string) $request->userAgent();

        return $userAgent !== ''
            ? \Illuminate\Support\Str::limit($userAgent, 120, '')
            : 'videomatch-web';
    }
}
