<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccountAppeal;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AppealController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $appeal = AccountAppeal::query()
            ->where('user_id', $request->user()->id)
            ->latest()
            ->first();

        return response()->json(['data' => $this->appealPayload($appeal)]);
    }

    public function store(Request $request): JsonResponse
    {
        return $this->createAppeal($request->user(), $request->validate([
            'reason' => ['required', 'string', 'min:20', 'max:5000'],
        ])['reason']);
    }

    public function submit(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'reason' => ['required', 'string', 'min:20', 'max:5000'],
        ]);

        $user = User::where('email', $data['email'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        return $this->createAppeal($user, $data['reason']);
    }

    private function createAppeal(User $user, string $reason): JsonResponse
    {
        if (! in_array($user->status ?? 'active', ['suspended', 'banned'], true)) {
            return response()->json([
                'message' => 'Appeals are only available for suspended or banned accounts.',
            ], 422);
        }

        $hasOpen = AccountAppeal::query()
            ->where('user_id', $user->id)
            ->where('status', 'open')
            ->exists();

        if ($hasOpen) {
            return response()->json([
                'message' => 'You already have an open appeal.',
            ], 422);
        }

        $appeal = AccountAppeal::create([
            'user_id' => $user->id,
            'reason' => $reason,
            'status' => 'open',
        ]);

        return response()->json([
            'message' => 'Appeal submitted. Our team will review it shortly.',
            'data' => $this->appealPayload($appeal),
        ], 201);
    }

    private function appealPayload(?AccountAppeal $appeal): ?array
    {
        if (! $appeal) {
            return null;
        }

        return [
            'id' => $appeal->id,
            'reason' => $appeal->reason,
            'status' => $appeal->status,
            'admin_notes' => $appeal->admin_notes,
            'created_at' => $appeal->created_at?->toIso8601String(),
            'resolved_at' => $appeal->resolved_at?->toIso8601String(),
        ];
    }
}
