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

  if (!interactive && reactions.length === 0) return null;

  return (
    <div
      className={cn(
        "mt-1 flex flex-wrap items-center gap-1",
        align === "end" ? "justify-end" : "justify-start",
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
              "flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors",
              r.reacted
                ? "border-accent bg-accent-soft text-ink"
                : "border-accent-soft bg-surface text-ink-muted hover:bg-accent-soft/30",
            )}
          >
            <span>{r.emoji}</span>
            <span className="tabular-nums">{r.count}</span>
          </button>
        ) : (
          <span
            key={r.emoji}
            className="flex items-center gap-1 rounded-full border border-accent-soft bg-surface px-2 py-0.5 text-xs text-ink-muted"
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
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-accent-soft/40 hover:text-ink"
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
