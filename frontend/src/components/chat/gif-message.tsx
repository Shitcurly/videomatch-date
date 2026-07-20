"use client";

import type { GifContent } from "@/lib/chat-content";
import { cn } from "@/lib/utils";

type GifMessageProps = {
  gif: GifContent;
  className?: string;
};

export function GifMessage({ gif, className }: GifMessageProps) {
  return (
    <figure className={cn("inline-block max-w-[min(280px,100%)]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={gif.url}
        alt={gif.title || "GIF"}
        loading="lazy"
        decoding="async"
        className="block h-auto max-h-72 w-auto max-w-full rounded-2xl object-contain"
        onError={(e) => {
          const img = e.currentTarget;
          if (gif.preview_url && img.src !== gif.preview_url) {
            img.src = gif.preview_url;
          }
        }}
      />
      <figcaption className="mt-1 text-[10px] text-ink-muted">via GIPHY</figcaption>
    </figure>
  );
}
