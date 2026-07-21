"use client";

import { useState } from "react";
import { SmilePlus } from "lucide-react";
import { EmojiPickerPopover } from "@/components/chat/emoji-picker-popover";
import type { MessageReaction } from "@/lib/api";
import { cn } from "@/lib/utils";

export function MessageReactions({
  reactions,
  onToggle,
  align,
  interactive = true,
  className,
}: {
  reactions: MessageReaction[];
  onToggle: (emoji: string) => void;
  align: "start" | "end";
  interactive?: boolean;
  className?: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  // Empty row is reserved for desktop hover actions / mobile long-press sheet.
  // Never leave a lone SmilePlus under every bubble on small screens.
  if (reactions.length === 0) return null;

  return (
    <div
      className={cn(
        "relative z-10 -mt-1 flex w-fit max-w-full flex-wrap items-center gap-1",
        align === "end" ? "self-end justify-end" : "self-start justify-start",
        className,
      )}
    >
      {reactions.map((r) =>
        interactive ? (
          <button
            key={r.emoji}
            type="button"
            onClick={() => onToggle(r.emoji)}
            className={cn(
              "flex min-h-6 items-center gap-1 rounded-full border px-2 py-0.5 text-xs shadow-[var(--shadow-soft)] backdrop-blur-sm transition-all hover:-translate-y-0.5",
              r.reacted
                ? "border-accent/60 bg-accent-soft/90 text-ink"
                : "border-accent-soft/70 bg-surface/95 text-ink-muted hover:border-accent/40 hover:bg-accent-soft/50",
            )}
          >
            <span>{r.emoji}</span>
            <span className="tabular-nums">{r.count}</span>
          </button>
        ) : (
          <span
            key={r.emoji}
            className="flex min-h-6 items-center gap-1 rounded-full border border-accent-soft/70 bg-surface/95 px-2 py-0.5 text-xs text-ink-muted shadow-[var(--shadow-soft)] backdrop-blur-sm"
          >
            <span>{r.emoji}</span>
            <span className="tabular-nums">{r.count}</span>
          </span>
        ),
      )}

      {interactive && (
        <div className="relative lg:hidden">
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            aria-label="Add reaction"
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-accent-soft/40 hover:text-ink"
          >
            <SmilePlus size={14} />
          </button>
          <EmojiPickerPopover
            open={pickerOpen}
            onClose={() => setPickerOpen(false)}
            onSelect={onToggle}
            align={align === "end" ? "end" : "start"}
          />
        </div>
      )}
    </div>
  );
}
