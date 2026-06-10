"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, Sparkles, Video, ImageIcon, User } from "lucide-react";
import { MeetLinkPanel } from "@/components/chat/meet-link-panel";
import { ConversationMediaGallery } from "@/components/chat/conversation-media-gallery";
import type { ConversationDetail } from "@/lib/api";
import { formatMatchedDate, matchSourceLabel } from "@/lib/chat-utils";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassPanel } from "@/components/ui/glass-panel";

const healthToneClass = {
  warm: "bg-sage/20 text-ink border-sage/30",
  cool: "bg-sky/20 text-ink border-sky/30",
  muted: "bg-muted-fill text-ink-muted border-accent-soft",
} as const;

type ContextTab = "profile" | "media" | "video";

const TABS: { id: ContextTab; label: string; icon: typeof User }[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "media", label: "Media", icon: ImageIcon },
  { id: "video", label: "Video", icon: Video },
];

export function ConversationContextRail({
  detail,
  conversationId,
  className,
  onMeetShared,
}: {
  detail: ConversationDetail | null;
  conversationId?: number;
  className?: string;
  onMeetShared?: () => void;
}) {
  const [tab, setTab] = useState<ContextTab>("profile");

  if (!detail) {
    return (
      <aside
        className={cn(
          "hidden min-h-[70vh] border-l border-accent-soft p-5 lg:block",
          className,
        )}
      >
        <GlassPanel className="p-6 text-center">
          <p className="font-display text-lg text-ink">Match context</p>
          <p className="mt-2 text-sm text-ink-muted">
            Select a conversation to see profile, shared media, and video links.
          </p>
        </GlassPanel>
      </aside>
    );
  }

  const { other_user: profile, conversation_health: health } = detail;
  const reel = profile.intro_reel;
  const convId = conversationId ?? detail.id;

  return (
    <aside
      className={cn(
        "flex min-h-[70vh] flex-col gap-3 border-l border-accent-soft p-4 lg:max-w-[320px]",
        className,
      )}
    >
      <div className="flex gap-1 rounded-xl bg-accent-soft/40 p-1" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
              tab === id
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-muted hover:text-ink",
            )}
          >
            <Icon size={12} />
            {label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <>
          <GlassPanel className="p-5">
            <div className="flex flex-col items-center text-center">
              <div className="h-20 w-20 overflow-hidden rounded-full bg-accent-soft">
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatar_url}
                    alt={`${profile.first_name}'s avatar`}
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
              <Badge className="mt-3 bg-accent-soft/80 text-xs text-ink">
                {matchSourceLabel(detail.match_source)}
              </Badge>
            </div>

            <div className="mt-5 space-y-3 border-t border-accent-soft/60 pt-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Matched</span>
                <span className="text-ink">{formatMatchedDate(detail.matched_at)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Messages</span>
                <span className="text-ink">{detail.message_count}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Profile</span>
                <span className="text-ink">{profile.completion_percent}% complete</span>
              </div>
            </div>
          </GlassPanel>

          <GlassPanel className="p-4">
            <p className="text-xs font-medium uppercase tracking-[0.15em] text-ink-muted">
              Conversation health
            </p>
            <p
              className={cn(
                "mt-2 inline-flex rounded-full border px-3 py-1 text-sm font-medium",
                healthToneClass[health.tone],
              )}
            >
              {health.label}
            </p>
            {detail.your_turn && !detail.closed_at && (
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                A thoughtful reply keeps momentum going — no pressure to be perfect.
              </p>
            )}
          </GlassPanel>

          {profile.bio && (
            <GlassPanel className="p-4">
              <p className="text-xs font-medium uppercase tracking-[0.15em] text-ink-muted">
                About
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink">{profile.bio}</p>
            </GlassPanel>
          )}

          {profile.reasons.length > 0 && (
            <GlassPanel className="p-4">
              <p className="mb-2 flex items-center gap-1 text-xs font-medium uppercase tracking-[0.15em] text-ink-muted">
                <Sparkles size={12} />
                Why you matched
              </p>
              <ul className="space-y-1.5">
                {profile.reasons.map((reason) => (
                  <li key={reason} className="flex items-center gap-2 text-sm text-ink">
                    <Heart size={12} className="shrink-0 text-accent" />
                    {reason}
                  </li>
                ))}
              </ul>
            </GlassPanel>
          )}

          {reel && (reel.video_url || reel.external_url) && (
            <GlassPanel className="p-4">
              <p className="mb-2 flex items-center gap-1 text-xs font-medium uppercase tracking-[0.15em] text-ink-muted">
                <Video size={12} />
                Intro reel
              </p>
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
            </GlassPanel>
          )}
        </>
      )}

      {tab === "media" && (
        <GlassPanel className="flex-1 p-4">
          <ConversationMediaGallery conversationId={convId} />
        </GlassPanel>
      )}

      {tab === "video" && !detail.closed_at && (
        <GlassPanel className="flex-1 p-4">
          <MeetLinkPanel conversationId={convId} onShared={onMeetShared} />
        </GlassPanel>
      )}

      {tab === "video" && detail.closed_at && (
        <GlassPanel className="p-4 text-sm text-ink-muted">
          This conversation is closed — video links are no longer available.
        </GlassPanel>
      )}

      <Link href="/matches" className="mt-auto">
        <Button variant="secondary" size="sm" className="w-full">
          View all matches
        </Button>
      </Link>
    </aside>
  );
}
