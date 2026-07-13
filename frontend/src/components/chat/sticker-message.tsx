"use client";

import type { StickerContent } from "@/lib/chat-content";
import { cn } from "@/lib/utils";

type StickerMessageProps = {
  sticker: StickerContent;
  className?: string;
};

export function StickerMessage({ sticker, className }: StickerMessageProps) {
  const isGiphy = sticker.provider === "giphy" || sticker.pack_id === "giphy";

  return (
    <div
      className={cn(
        "relative",
        isGiphy ? "h-48 w-48 sm:h-52 sm:w-52" : "h-44 w-44",
        !isGiphy &&
          sticker.animated &&
          "motion-safe:animate-[sticker-float_1.4s_ease-in-out_infinite]",
        className,
      )}
      title={sticker.label}
    >
      {sticker.animated && (
        <span className="sr-only">Animated sticker</span>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={sticker.url}
        alt={sticker.label}
        loading="lazy"
        decoding="async"
        width={sticker.width || undefined}
        height={sticker.height || undefined}
        className="h-full w-full object-contain drop-shadow-md"
      />
      {isGiphy && (
        <span className="mt-1 block text-center text-[9px] text-ink-muted">
          via GIPHY
        </span>
      )}
    </div>
  );
}
