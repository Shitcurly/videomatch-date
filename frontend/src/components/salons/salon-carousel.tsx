"use client";

import { useCallback, useMemo } from "react";
import { SalonCard } from "@/components/salons/salon-card";
import { SalonCardSkeleton } from "@/components/salons/salon-card-skeleton";
import {
  Carousel,
  CarouselSlide,
} from "@/components/ui/carousel";
import type { Salon } from "@/lib/api";
import { cn } from "@/lib/utils";

const SLIDE_WIDTH =
  "w-[min(88vw,22rem)] sm:w-[min(44vw,22rem)] lg:w-[min(32vw,22rem)]";

type SalonCarouselProps = {
  salons: Salon[];
  loading?: boolean;
  skeletonCount?: number;
  autoplay?: boolean;
  className?: string;
  label?: string;
  onActiveSalonChange?: (salon: Salon | null, index: number) => void;
};

export function SalonCarousel({
  salons,
  loading = false,
  skeletonCount = 3,
  autoplay = true,
  className,
  label = "Salon experiences",
  onActiveSalonChange,
}: SalonCarouselProps) {
  const slides = useMemo(() => {
    if (loading) {
      return Array.from({ length: skeletonCount }, (_, i) => (
        <CarouselSlide key={`sk-${i}`} gap={20} className={cn(SLIDE_WIDTH, "md:self-stretch")}>
          <SalonCardSkeleton />
        </CarouselSlide>
      ));
    }
    return salons.map((salon) => (
      <CarouselSlide key={salon.id} gap={20} className={cn(SLIDE_WIDTH, "md:self-stretch")}>
        <SalonCard salon={salon} elevated />
      </CarouselSlide>
    ));
  }, [loading, salons, skeletonCount]);

  const handleSlideChange = useCallback(
    (index: number) => {
      onActiveSalonChange?.(salons[index] ?? null, index);
    },
    [onActiveSalonChange, salons],
  );

  if (!loading && salons.length === 0) {
    return null;
  }

  return (
    <Carousel
      className={className}
      loop={!loading && salons.length > 1}
      autoplayMs={autoplay && !loading && salons.length > 1 ? 4500 : 0}
      pauseOnHover
      label={label}
      gap={20}
      showControls={!loading && salons.length > 1}
      onSlideChange={!loading ? handleSlideChange : undefined}
    >
      {slides}
    </Carousel>
  );
}
