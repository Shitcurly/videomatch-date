"use client";

import { useState } from "react";
import { Heart, X, Play } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  const [showReel, setShowReel] = useState(false);
  const reelUrl = profile.intro_reel?.video_url ?? profile.intro_reel?.external_url;

  return (
    <GlassPanel className="overflow-hidden">
      <div className="relative aspect-[3/4] max-h-[420px] bg-gradient-to-br from-accent-soft/80 to-canvas">
        {profile.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.avatar_url}
            alt={profile.first_name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-6xl text-accent/40">
            {profile.first_name[0]}
          </div>
        )}
        {reelUrl && (
          <button
            type="button"
            onClick={() => setShowReel(!showReel)}
            className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-surface/90 shadow-lg"
          >
            <Play size={20} className="ml-0.5 text-ink" />
          </button>
        )}
      </div>

      {showReel && reelUrl && (
        <div className="border-t border-accent-soft p-4">
          {profile.intro_reel?.video_url ? (
            <video src={profile.intro_reel.video_url} controls className="w-full rounded-xl" />
          ) : (
            <a
              href={reelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-accent hover:underline"
            >
              Watch intro reel
            </a>
          )}
        </div>
      )}

      <div className="p-6">
        <h2 className="font-display text-2xl text-ink">{profile.first_name}</h2>
        {profile.headline && (
          <p className="mt-1 text-sm text-ink-muted">{profile.headline}</p>
        )}
        {profile.bio && (
          <p className="mt-3 text-sm text-ink-muted leading-relaxed line-clamp-3">
            {profile.bio}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {profile.reasons.map((r) => (
            <Badge key={r}>{r}</Badge>
          ))}
        </div>

        <div className="mt-8 flex gap-3">
          <Button
            variant="ghost"
            className="flex-1 gap-2 text-ink-muted"
            onClick={onNotNow}
            disabled={disabled}
          >
            <X size={18} />
            Not now
          </Button>
          <Button className="flex-1 gap-2" onClick={onCurious} disabled={disabled}>
            <Heart size={18} />
            Curious
          </Button>
        </div>
      </div>
    </GlassPanel>
  );
}
