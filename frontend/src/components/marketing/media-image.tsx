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
          "rounded-2xl bg-gradient-to-br from-accent-soft via-rose/30 to-canvas flex items-center justify-center",
          className,
        )}
      >
        <span className="text-sm text-ink-muted px-4 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <div className={cn(aspect, "relative overflow-hidden rounded-2xl bg-surface-tint", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
