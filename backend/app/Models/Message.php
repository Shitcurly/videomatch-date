<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Message extends Model
{
    protected $fillable = [
        'conversation_id',
        'client_message_id',
        'reply_to_message_id',
        'user_id',
        'body',
        'payload',
        'type',
        'meet_link_id',
        'read_at',
        'edited_at',
        'deleted_at',
        'attachment_path',
        'attachment_mime',
        'attachment_name',
        'attachment_size',
        'attachment_review_status',
    ];

    protected function casts(): array
    {
        return [
            'read_at' => 'datetime',
            'edited_at' => 'datetime',
            'deleted_at' => 'datetime',
            'payload' => 'array',
        ];
    }

    public function isDeleted(): bool
    {
        return $this->deleted_at !== null;
    }

    public function isEditableBy(int $userId): bool
    {
        if ($this->user_id !== $userId || $this->isDeleted()) {
            return false;
        }

        if ($this->type !== 'text' && $this->type !== 'rich_text') {
            return false;
        }

        if (trim(strip_tags((string) $this->body)) === '') {
            return false;
        }

        $window = (int) config('videomatch.message_edit_window_minutes', 0);

        // 0 (or negative) = no time limit — own text/rich_text messages stay editable.
        if ($window <= 0) {
            return true;
        }

        return $this->created_at->gte(now()->subMinutes($window));
    }

    public function isDeletableBy(int $userId): bool
    {
        if ($this->user_id !== $userId || $this->isDeleted()) {
            return false;
        }

        return in_array($this->type, ['text', 'rich_text', 'image', 'voice', 'gif', 'sticker'], true);
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function meetLink(): BelongsTo
    {
        return $this->belongsTo(MeetLink::class);
    }

    public function reactions(): HasMany
    {
        return $this->hasMany(MessageReaction::class);
    }

    public function replyTo(): BelongsTo
    {
        return $this->belongsTo(Message::class, 'reply_to_message_id');
    }

    /**
     * A short, type-aware text preview used for quoted replies and previews.
     */
    public function previewText(): string
    {
        return match ($this->type) {
            'meet_link' => 'Video call',
            'image' => $this->body !== '' ? $this->body : 'Photo',
            'voice' => 'Voice message',
            'gif' => 'GIF',
            'sticker' => 'Sticker',
            'rich_text' => mb_substr(\App\Support\ChatHtmlSanitizer::toPlainText((string) $this->body), 0, 120),
            default => mb_substr(strip_tags((string) $this->body), 0, 120),
        };
    }

    /**
     * @return list<array{emoji: string, count: int, reacted: bool}>
     */
    public function reactionSummary(?int $viewerId): array
    {
        if (! $this->relationLoaded('reactions')) {
            $this->load('reactions');
        }

        return $this->reactions
            ->groupBy('emoji')
            ->map(fn ($group, $emoji) => [
                'emoji' => $emoji,
                'count' => $group->count(),
                'reacted' => $viewerId !== null && $group->contains('user_id', $viewerId),
            ])
            ->values()
            ->all();
    }

    public function attachmentUrl(): ?string
    {
        if (! $this->attachment_path) {
            return null;
        }

        return url(Storage::disk('public')->url($this->attachment_path));
    }

    /**
     * @return array{url: string, mime: string|null, name: string|null, size: int|null}|null
     */
    public function attachmentPayload(): ?array
    {
        $url = $this->attachmentUrl();
        if (! $url) {
            return null;
        }

        return [
            'url' => $url,
            'mime' => $this->attachment_mime,
            'name' => $this->attachment_name,
            'size' => $this->attachment_size,
        ];
    }
}
