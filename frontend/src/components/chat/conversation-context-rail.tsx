"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Sparkles, Video, ImageIcon, User, X } from "lucide-react";
import { MeetLinkPanel } from "@/components/chat/meet-link-panel";
import { ConversationMediaGallery } from "@/components/chat/conversation-media-gallery";
import type { ConversationDetail } from "@/lib/api";
import { formatMatchedDate, matchSourceLabel } from "@/lib/chat-utils";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassPanel } from "@/components/ui/glass-panel";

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
  onClose,
  onMeetShared,
}: {
  detail: ConversationDetail | null;
  conversationId?: number;
  className?: string;
  onClose?: () => void;
  onMeetShared?: () => void;
}) {
  const [tab, setTab] = useState<ContextTab>("profile");

  useEffect(() => {
    if (!onClose) return;
    const close = onClose;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!detail) {
    return (
      <aside
        className={cn(
          "flex min-h-0 flex-col border-l border-accent-soft p-4",
          className,
        )}
      >
        {onClose && (
          <div className="mb-3 flex justify-end">
            <CloseButton onClose={onClose} />
          </div>
        )}
        <GlassPanel className="p-6 text-center">
          <p className="font-display text-lg text-ink">Match context</p>
          <p className="mt-2 text-sm text-ink-muted">
            Select a conversation to see profile, shared media, and video links.
          </p>
        </GlassPanel>
      </aside>
    );
  }

  const { other_user: profile } = detail;
  const reel = profile.intro_reel;
  const convId = conversationId ?? detail.id;

  return (
    <aside
      className={cn(
        "flex min-h-0 flex-col overflow-hidden border-l border-accent-soft",
        className,
      )}
      aria-label={`${profile.first_name}'s profile panel`}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-accent-soft/60 px-3 py-2.5">
        <div
          className="flex min-w-0 flex-1 gap-1 rounded-xl bg-accent-soft/40 p-1"
          role="tablist"
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors duration-150 ease-out",
                tab === id
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              <Icon size={12} className="shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
        {onClose && <CloseButton onClose={onClose} />}
      </div>

      <div className="scrollbar-none flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden p-3">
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
                <p className="font-display mt-3 text-xl text-ink">
                  {profile.first_name}
                </p>
                {profile.headline && (
                  <p className="mt-1 text-sm text-ink-muted">{profile.headline}</p>
                )}
                <Badge className="mt-3 bg-accent-soft/80 text-xs text-ink">
                  {matchSourceLabel(detail.match_source)}
                </Badge>
              </div>

              <p className="mt-4 text-sm text-ink-muted">
                Matched {formatMatchedDate(detail.matched_at)}
              </p>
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
                    <li
                      key={reason}
                      className="flex items-center gap-2 text-sm text-ink"
                    >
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
          <GlassPanel className="min-w-0 p-4">
            <ConversationMediaGallery conversationId={convId} />
          </GlassPanel>
        )}

        {tab === "video" && !detail.closed_at && (
          <GlassPanel className="min-w-0 overflow-hidden p-4">
            <MeetLinkPanel
              conversationId={convId}
              embedded
              onShared={onMeetShared}
            />
          </GlassPanel>
        )}

        {tab === "video" && detail.closed_at && (
          <GlassPanel className="p-4 text-sm text-ink-muted">
            This conversation is closed — video links are no longer available.
          </GlassPanel>
        )}

        <Link href="/matches" className="mt-auto block pb-1">
          <Button variant="secondary" size="sm" className="w-full">
            View all matches
          </Button>
        </Link>
      </div>
    </aside>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close profile panel"
      title="Close"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors duration-150 ease-out hover:bg-accent-soft/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <X size={16} />
    </button>
  );
}
