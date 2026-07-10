"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { ConversationMediaGallery } from "@/components/chat/conversation-media-gallery";
import type { ConversationDetail } from "@/lib/api";
import { formatMatchedDate, matchSourceLabel } from "@/lib/chat-utils";

export function ProfilePeek({
  detail,
  conversationId,
}: {
  detail: ConversationDetail;
  conversationId: number;
}) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const profile = detail.other_user;
  const reel = profile.intro_reel;

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center">
        <div className="mx-auto h-20 w-20 overflow-hidden rounded-full bg-accent-soft">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={`${profile.first_name}'s avatar`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-display text-2xl text-accent">
              {profile.first_name[0]}
            </div>
          )}
        </div>
        <p className="font-display mt-3 text-xl text-ink">{profile.first_name}</p>
        {profile.headline && (
          <p className="mt-1 text-sm text-ink-muted">{profile.headline}</p>
        )}
        <p className="mt-2 text-xs text-ink-muted">
          {matchSourceLabel(detail.match_source)} · Matched {formatMatchedDate(detail.matched_at)}
        </p>
      </div>

      {profile.bio && (
        <p className="text-sm leading-relaxed text-ink">{profile.bio}</p>
      )}

      {profile.reasons.length > 0 && (
        <ul className="space-y-1 text-sm text-ink-muted">
          {profile.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      {reel && (reel.video_url || reel.external_url) && (
        <div>
          {reel.video_url ? (
            <video
              src={reel.video_url}
              controls
              className="w-full rounded-xl bg-canvas"
              playsInline
            />
          ) : (
            <a
              href={reel.external_url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-accent hover:underline"
            >
              Watch intro reel
            </a>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setMediaOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-xl border border-accent-soft px-3 py-2.5 text-sm text-ink hover:bg-accent-soft/30"
      >
        Shared photos & voice
        {mediaOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {mediaOpen && (
        <ConversationMediaGallery conversationId={conversationId} />
      )}
    </div>
  );
}
