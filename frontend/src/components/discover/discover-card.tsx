"use client";

import { useEffect, useState } from "react";
import { Heart, X, Play, Video } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { mediaUrl } from "@/lib/media-url";
import { cn } from "@/lib/utils";
import type { DiscoverProfile } from "@/lib/api";

export function DiscoverCard({
  profile,
  onCurious,
  onNotNow,
  disabled,
}: {
  profile: DiscoverProfile;
  onCurious: () => void;
  onNotNow: () => void;
  disabled?: boolean;
}) {
  const [reelPlaying, setReelPlaying] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const avatarSrc = mediaUrl(profile.avatar_url);

  useEffect(() => {
    setReelPlaying(false);
    setIntroComplete(false);
  }, [profile.id]);
  const videoSrc = mediaUrl(profile.intro_reel?.video_url ?? null);
  const externalReel = profile.intro_reel?.external_url;
  const hasReel = Boolean(videoSrc || externalReel);
  const gated = hasReel && !introComplete;
  const actionsDisabled = Boolean(disabled || gated);

  return (
    <GlassPanel className="overflow-hidden">
      {/* Identity — small avatar, name, headline */}
      <div className="flex items-start gap-3 border-b border-accent-soft/60 p-4">
        <div className="relative shrink-0">
          {avatarSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarSrc}
              alt=""
              className="h-12 w-12 rounded-full object-cover ring-2 ring-accent-soft"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft/80 font-display text-lg text-accent">
              {profile.first_name[0]}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="font-display text-xl leading-tight text-ink">
            {profile.first_name}
            {profile.age ? (
              <span className="font-sans text-base font-normal text-ink-muted">
                , {profile.age}
              </span>
            ) : null}
          </h2>
          {profile.headline && (
            <p className="mt-0.5 line-clamp-2 text-sm text-ink-muted">
              {profile.headline}
            </p>
          )}
        </div>
      </div>

      {/* Intro reel — primary media, between identity and story */}
      {hasReel && (
        <div className="p-4 pb-0">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
            <Video size={14} className="text-accent" aria-hidden />
            Intro reel
          </div>
          <div
            className={cn(
              "relative overflow-hidden rounded-xl bg-gradient-to-br from-accent-soft/50 via-rose/20 to-canvas",
              "aspect-video max-h-[220px] w-full",
            )}
          >
            {reelPlaying && videoSrc ? (
              <video
                src={videoSrc}
                controls
                autoPlay
                playsInline
                onEnded={() => setIntroComplete(true)}
                className="h-full w-full object-cover"
              />
            ) : reelPlaying && externalReel ? (
              <div className="flex h-full min-h-[140px] flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm text-ink-muted">
                  Opens their hosted intro in a new tab.
                </p>
                <a
                  href={externalReel}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-accent hover:underline"
                  onClick={() => setIntroComplete(true)}
                >
                  Watch intro reel
                </a>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setReelPlaying(true)}
                className="group flex h-full min-h-[140px] w-full flex-col items-center justify-center gap-2 p-4 transition-colors hover:bg-ink/[0.03]"
                aria-label={`Play ${profile.first_name}'s intro reel`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface/95 shadow-[var(--shadow-soft)] ring-1 ring-accent-soft transition-transform group-hover:scale-105">
                  <Play size={20} className="ml-0.5 text-ink" fill="currentColor" />
                </span>
                <span className="text-sm text-ink-muted group-hover:text-ink">
                  Watch intro
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Photo gallery strip */}
      {profile.photos && profile.photos.length > 1 && (
        <div className="px-4 pt-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {profile.photos.map((ph) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={ph.id}
                src={mediaUrl(ph.url) ?? ph.url}
                alt=""
                className="h-20 w-20 shrink-0 rounded-lg object-cover ring-1 ring-accent-soft"
              />
            ))}
          </div>
        </div>
      )}

      {/* Bio, signals, actions */}
      <div className="p-4 pt-4 sm:p-6">
        {profile.bio && (
          <p className="text-sm leading-relaxed text-ink-muted line-clamp-4">
            {profile.bio}
          </p>
        )}
        {profile.reasons.length > 0 && (
          <div className={cn("flex flex-wrap gap-2", profile.bio ? "mt-4" : "")}>
            {profile.reasons.map((r) => (
              <Badge key={r}>{r}</Badge>
            ))}
          </div>
        )}

        {gated && (
          <p className={cn("mt-5 text-xs text-ink-muted", (profile.bio || profile.reasons.length) && "mt-4")}>
            Watch the intro reel to unlock interest actions.
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <Button
            variant="ghost"
            className="flex-1 gap-2 text-ink-muted"
            onClick={onNotNow}
            disabled={actionsDisabled}
          >
            <X size={18} />
            Not now
          </Button>
          <Button className="flex-1 gap-2" onClick={onCurious} disabled={actionsDisabled}>
            <Heart size={18} />
            Curious
          </Button>
        </div>
      </div>
    </GlassPanel>
  );
}
