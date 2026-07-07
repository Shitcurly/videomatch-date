<?php

namespace App\Support;

class MediaVisibility
{
    /**
     * Whether a piece of user-uploaded media should be shown to *other* users,
     * given its review status. Owners always see their own media, so callers
     * should skip this check when rendering the uploader's own view.
     *
     * - Rejected media is never shown (the file is normally deleted on
     *   rejection, but this stays safe if a row lingers).
     * - When pre-moderation is enabled, only approved media is shown; anything
     *   still pending is withheld until an admin approves it.
     * - A null status means the media type is not moderated (e.g. voice notes)
     *   and is always visible.
     */
    public static function visible(?string $status): bool
    {
        if ($status === 'rejected') {
            return false;
        }

        if (config('videomatch.media_premoderation') && $status !== null && $status !== 'approved') {
            return false;
        }

        return true;
    }
}
