"use client";

import { useState } from "react";
import { SmilePlus } from "lucide-react";
import type { MessageReaction } from "@/lib/api";
import { cn } from "@/lib/utils";

const QUICK_EMOJIS = ["❤️", "😂", "👍", "😮", "😢", "🔥"];

const EXPANDED_EMOJIS = [
  "❤️", "😂", "👍", "😮", "😢", "🔥",
  "🙏", "👏", "🎉", "💯", "✨", "😍",
  "🤔", "😅", "🥰", "💕", "👀", "🙌",
  "😊", "🤗", "💪", "⭐", "🌹", "☕",
];

export function MessageReactions({
  reactions,
  onToggle,
  align,
  interactive = true,
}: {
  reactions: MessageReaction[];
  onToggle: (emoji: string) => void;
  align: "start" | "end";
  interactive?: boolean;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  if (!interactive && reactions.length === 0) return null;

  return (
    <div
      className={cn(
        "mt-1 flex flex-wrap items-center gap-1",
        align === "end" ? "justify-end" : "justify-start",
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
        <div className="relative">
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            aria-label="Add reaction"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-opacity hover:bg-accent-soft/40 hover:text-ink max-lg:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
          >
            <SmilePlus size={14} />
          </button>

          {pickerOpen && (
            <>
              <button
                type="button"
                aria-hidden
                tabIndex={-1}
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setPickerOpen(false)}
              />
              <div
                className={cn(
                  "absolute bottom-full z-50 mb-1 rounded-2xl border border-accent-soft bg-surface p-2 shadow-[var(--shadow-lift)]",
                  align === "end" ? "right-0" : "left-0",
                )}
              >
                <div className="mb-1 flex gap-1 border-b border-accent-soft/60 pb-1">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={`quick-${emoji}`}
                      type="button"
                      onClick={() => {
                        onToggle(emoji);
                        setPickerOpen(false);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-base hover:bg-accent-soft/50"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-6 gap-0.5">
                  {EXPANDED_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        onToggle(emoji);
                        setPickerOpen(false);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-base hover:bg-accent-soft/50"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
