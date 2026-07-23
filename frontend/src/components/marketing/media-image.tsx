"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  aspect?: string;
}

/** Image with graceful fallback until user adds generated media */
export function MediaImage({
  src,
  alt,
  className,
  aspect = "aspect-[4/3]",
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={cn(
          aspect,
          "rounded-2xl bg-gradient-to-br from-accent-soft via-rose/40 to-canvas flex flex-col items-center justify-center gap-2 border border-accent-soft/60",
          className,
        )}
      >
        <span className="text-xs font-medium uppercase tracking-wider text-ink-muted/80">
          Image unavailable
        </span>
        <span className="text-sm text-ink px-4 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <div className={cn(aspect, "relative overflow-hidden rounded-2xl bg-surface-tint", className)}>
      {/* Absolute fill: percentage height on in-flow imgs breaks inside flex-stretch
          carousels (thin strip + empty aspect box after Embla reInit / reload). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
