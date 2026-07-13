"use client";

import type { GifContent } from "@/lib/chat-content";
import { cn } from "@/lib/utils";

type GifMessageProps = {
  gif: GifContent;
  className?: string;
};

export function GifMessage({ gif, className }: GifMessageProps) {
  return (
    <figure className={cn("max-w-[280px]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={gif.url}
        alt={gif.title || "GIF"}
        loading="lazy"
        decoding="async"
        width={gif.width || undefined}
        height={gif.height || undefined}
        className="max-h-72 w-full rounded-2xl object-contain"
      />
      <figcaption className="mt-1 text-[10px] text-ink-muted">via GIPHY</figcaption>
    </figure>
  );
}
