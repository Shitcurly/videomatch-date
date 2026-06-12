"use client";

import { useEffect, useState } from "react";
import { searchEmojiShortcodes, type EmojiSuggestion } from "@/lib/emoji-search";
import { cn } from "@/lib/utils";

export function detectEmojiQuery(
  text: string,
  caret: number,
): { query: string; start: number } | null {
  const before = text.slice(0, caret);
  const match = before.match(/:([a-z0-9_+-]{2,})$/i);
  if (!match || match.index == null) return null;
  return { query: match[1], start: match.index };
}

type EmojiAutocompleteProps = {
  text: string;
  caret: number;
  onPick: (native: string, replaceStart: number, replaceEnd: number) => void;
  className?: string;
};

export function EmojiAutocomplete({
  text,
  caret,
  onPick,
  className,
}: EmojiAutocompleteProps) {
  const [active, setActive] = useState(0);
  const detected = detectEmojiQuery(text, caret);
  const suggestions: EmojiSuggestion[] = detected
    ? searchEmojiShortcodes(detected.query)
    : [];

  useEffect(() => {
    setActive(0);
  }, [detected?.query]);

  if (!detected || suggestions.length === 0) return null;

  return (
    <ul
      className={cn(
        "absolute bottom-full left-0 z-50 mb-2 max-h-48 w-full overflow-y-auto rounded-xl border border-accent-soft bg-surface py-1 shadow-[var(--shadow-lift)]",
        className,
      )}
      role="listbox"
    >
      {suggestions.map((s, i) => (
        <li key={`${s.shortcode}-${s.native}`}>
          <button
            type="button"
            role="option"
            aria-selected={i === active}
            className={cn(
              "flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent-soft/40",
              i === active && "bg-accent-soft/50",
            )}
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(s.native, detected.start, caret);
            }}
          >
            <span className="text-lg">{s.native}</span>
            <span className="text-ink-muted">:{s.shortcode}:</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function applyEmojiAutocomplete(
  text: string,
  native: string,
  start: number,
  end: number,
): { value: string; caret: number } {
  const next = `${text.slice(0, start)}${native} ${text.slice(end)}`;
  const caret = start + native.length + 1;
  return { value: next, caret };
}
