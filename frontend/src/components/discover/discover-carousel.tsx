"use client";

import { useMemo, useState } from "react";
import { DiscoverCard } from "@/components/discover/discover-card";
import { Carousel, CarouselSlide } from "@/components/ui/carousel";
import type { DiscoverProfile } from "@/lib/api";
import { cn } from "@/lib/utils";

// One dominant, centered card at a time — with just a faint peek of the
// neighbours to signal there's more — so each profile gets a deliberate look
// rather than becoming one tile in an endless row.
const SLIDE_WIDTH = "w-[min(90vw,26rem)]";

type DiscoverCarouselProps = {
  profiles: DiscoverProfile[];
  onAction: (profile: DiscoverProfile, action: "curious" | "not_now") => void;
  actingId: number | null;
  className?: string;
  label?: string;
};

/**
 * Horizontal card flow for Discover, mirroring the salons carousel: drag,
 * wheel, arrow controls, edge fades and infinite loop. Autoplay is intentionally
 * off — each profile needs a deliberate decision, so the deck advances only on
 * user intent.
 */
export function DiscoverCarousel({
  profiles,
  onAction,
  actingId,
  className,
  label = "Curated introductions",
}: DiscoverCarouselProps) {
  const [active, setActive] = useState(0);
  const slides = useMemo(
    () =>
      profiles.map((profile) => (
        <CarouselSlide
          key={profile.id}
          gap={20}
          className={cn(SLIDE_WIDTH, "self-stretch")}
        >
          <DiscoverCard
            profile={profile}
            onCurious={() => onAction(profile, "curious")}
            onNotNow={() => onAction(profile, "not_now")}
            disabled={actingId === profile.id}
          />
        </CarouselSlide>
      )),
    [profiles, onAction, actingId],
  );

  if (profiles.length === 0) return null;

  return (
    <div className={className}>
      <Carousel
        loop={profiles.length > 1}
        autoplayMs={0}
        pauseOnHover
        align="center"
        label={label}
        gap={20}
        showControls={profiles.length > 1}
        onSlideChange={setActive}
      >
        {slides}
      </Carousel>

      {profiles.length > 1 && (
        <p className="mt-4 text-center text-xs text-ink-muted" aria-live="polite">
          {Math.min(active + 1, profiles.length)} of {profiles.length}
        </p>
      )}
    </div>
  );
}
