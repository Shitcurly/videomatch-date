"use client";

import { Pin, PinOff } from "lucide-react";
import { cn } from "@/lib/utils";

type InboxRowPinProps = {
  pinned: boolean;
  onToggle: () => void;
  /** Behind the row — mobile swipe-to-pin only */
  variant: "swipe" | "inline";
};

export function InboxRowPin({ pinned, onToggle, variant }: InboxRowPinProps) {
  if (variant === "swipe") {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex h-11 w-11 items-center justify-center rounded-full text-ink"
        aria-label={pinned ? "Unpin conversation" : "Pin conversation"}
      >
        {pinned ? <PinOff size={18} /> : <Pin size={18} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      className={cn(
        "group/pin hidden h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted transition-opacity",
        "hover:bg-accent-soft/50 hover:text-ink lg:flex",
        pinned
          ? "text-accent opacity-100"
          : "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100",
      )}
      aria-label={pinned ? "Unpin conversation" : "Pin conversation"}
    >
      {pinned ? (
        <>
          <Pin
            size={13}
            className="fill-current group-hover/pin:hidden"
            strokeWidth={2.5}
          />
          <PinOff size={14} className="hidden group-hover/pin:block" />
        </>
      ) : (
        <Pin size={14} />
      )}
    </button>
  );
}
