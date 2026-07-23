"use client";

import { useCallback, useMemo } from "react";
import { ThemedEventCard } from "@/components/themed-events/themed-event-card";
import { ThemedEventCardSkeleton } from "@/components/themed-events/themed-event-card-skeleton";
import {
  Carousel,
  CarouselSlide,
} from "@/components/ui/carousel";
import type { ThemedEvent } from "@/lib/api";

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

// Embla's infinite loop leaves a blank gap when the slides don't overflow the
// viewport enough to wrap the first slide into the trailing space. Repeat only
// when there are enough distinct events (>3); smaller sets stay as-is.
const MIN_LOOP_SLIDES = 8;

export function ThemedEventCarousel({
  themedEvents,
  loading = false,
  skeletonCount = 3,
  autoplay = true,
  className,
  label = "Themed Event experiences",
  onActiveThemedEventChange,
}: ThemedEventCarouselProps) {
  const shouldLoop = !loading && themedEvents.length > 3;

  // Repeat only when there are more than 3 events so the carousel can loop
  // seamlessly. With 3 or fewer, show each event once (no duplicates).
  const displayEvents = useMemo(() => {
    if (loading || themedEvents.length <= 3) {
      return themedEvents;
    }
    const repeats = Math.ceil(MIN_LOOP_SLIDES / themedEvents.length);
    if (repeats <= 1) return themedEvents;
    return Array.from({ length: repeats }, () => themedEvents).flat();
  }, [loading, themedEvents]);

  const slides = useMemo(() => {
    if (loading) {
      return Array.from({ length: skeletonCount }, (_, i) => (
        <CarouselSlide key={`sk-${i}`} gap={20} className={SLIDE_WIDTH}>
          <div className="flex min-h-0 flex-1 flex-col">
            <ThemedEventCardSkeleton />
          </div>
        </CarouselSlide>
      ));
    }
    return displayEvents.map((themedEvent, i) => (
      <CarouselSlide
        key={`${themedEvent.id}-${i}`}
        gap={20}
        className={SLIDE_WIDTH}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <ThemedEventCard themedEvent={themedEvent} elevated />
        </div>
      </CarouselSlide>
    ));
  }, [loading, displayEvents, skeletonCount]);

  const handleSlideChange = useCallback(
    (index: number) => {
      const len = themedEvents.length;
      // Map the (possibly repeated) slide index back to the real event.
      const themedEvent = len > 0 ? themedEvents[index % len] : null;
      onActiveThemedEventChange?.(themedEvent ?? null, index);
    },
    [onActiveThemedEventChange, themedEvents],
  );

  if (!loading && themedEvents.length === 0) {
    return null;
  }

  return (
    <Carousel
      className={className}
      loop={shouldLoop}
      autoplayMs={autoplay && shouldLoop ? 4500 : 0}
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
