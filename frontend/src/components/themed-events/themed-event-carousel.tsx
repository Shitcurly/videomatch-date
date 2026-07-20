"use client";

import { useCallback, useMemo } from "react";
import { ThemedEventCard } from "@/components/themed-events/themed-event-card";
import { ThemedEventCardSkeleton } from "@/components/themed-events/themed-event-card-skeleton";
import {
  Carousel,
  CarouselSlide,
} from "@/components/ui/carousel";
import type { ThemedEvent } from "@/lib/api";
import { cn } from "@/lib/utils";

const SLIDE_WIDTH =
  "w-[min(88vw,22rem)] sm:w-[min(44vw,22rem)] lg:w-[min(32vw,22rem)]";

type ThemedEventCarouselProps = {
  themedEvents: ThemedEvent[];
  loading?: boolean;
  skeletonCount?: number;
  autoplay?: boolean;
  className?: string;
  label?: string;
  onActiveThemedEventChange?: (themedEvent: ThemedEvent | null, index: number) => void;
};

export function ThemedEventCarousel({
  themedEvents,
  loading = false,
  skeletonCount = 3,
  autoplay = true,
  className,
  label = "Themed Event experiences",
  onActiveThemedEventChange,
}: ThemedEventCarouselProps) {
  const slides = useMemo(() => {
    if (loading) {
      return Array.from({ length: skeletonCount }, (_, i) => (
        <CarouselSlide key={`sk-${i}`} gap={20} className={cn(SLIDE_WIDTH, "md:self-stretch")}>
          <ThemedEventCardSkeleton />
        </CarouselSlide>
      ));
    }
    return themedEvents.map((themedEvent) => (
      <CarouselSlide key={themedEvent.id} gap={20} className={cn(SLIDE_WIDTH, "md:self-stretch")}>
        <ThemedEventCard themedEvent={themedEvent} elevated />
      </CarouselSlide>
    ));
  }, [loading, themedEvents, skeletonCount]);

  const handleSlideChange = useCallback(
    (index: number) => {
      onActiveThemedEventChange?.(themedEvents[index] ?? null, index);
    },
    [onActiveThemedEventChange, themedEvents],
  );

  if (!loading && themedEvents.length === 0) {
    return null;
  }

  return (
    <Carousel
      className={className}
      loop={!loading && themedEvents.length > 1}
      autoplayMs={autoplay && !loading && themedEvents.length > 1 ? 4500 : 0}
      pauseOnHover
      label={label}
      gap={20}
      showControls={!loading && themedEvents.length > 1}
      onSlideChange={!loading ? handleSlideChange : undefined}
    >
      {slides}
    </Carousel>
  );
}
