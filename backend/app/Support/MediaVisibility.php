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
     * - Moderated media is shown only after approval; pending media must never
     *   leak through based on an environment setting.
     * - A null status means the media type is not moderated (e.g. voice notes)
     *   and is always visible.
     */
    public static function visible(?string $status): bool
    {
        return $status === null || $status === 'approved';
    }
}
