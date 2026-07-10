"use client";

import { useMemo } from "react";
import { DiscoverCard } from "@/components/discover/discover-card";
import { Carousel, CarouselSlide } from "@/components/ui/carousel";
import type { DiscoverProfile } from "@/lib/api";
import { cn } from "@/lib/utils";

const SLIDE_WIDTH =
  "w-[min(88vw,24rem)] sm:w-[min(46vw,24rem)] lg:w-[min(32vw,24rem)]";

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
    <Carousel
      className={className}
      loop={profiles.length > 1}
      autoplayMs={0}
      pauseOnHover
      label={label}
      gap={20}
      showControls={profiles.length > 1}
    >
      {slides}
    </Carousel>
  );
}
