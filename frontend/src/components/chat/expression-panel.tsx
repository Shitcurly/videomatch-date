"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import data from "@emoji-mart/data";
import { GifPicker } from "@/components/chat/gif-picker";
import type { GifContent } from "@/lib/chat-content";
import { recordRecentEmoji } from "@/lib/emoji-storage";
import { cn } from "@/lib/utils";
import { useEmojiMartScrollbarFix } from "@/hooks/use-emoji-mart-scrollbar-fix";

const Picker = dynamic(() => import("@emoji-mart/react"), { ssr: false });

export type ExpressionTab = "emoji" | "gifs";

type ExpressionPanelProps = {
  open: boolean;
  initialTab?: ExpressionTab;
  onClose: () => void;
  onEmoji: (emoji: string) => void;
  onGif: (gif: GifContent) => void;
  /** Anchor element for desktop popover placement. */
  anchorRef?: React.RefObject<HTMLElement | null>;
};

const TABS: { id: ExpressionTab; label: string }[] = [
  { id: "emoji", label: "Emoji" },
  { id: "gifs", label: "GIFs" },
];

function emojiNative(emoji: {
  native?: string;
  unified?: string;
}): string | null {
  if (emoji.native) return emoji.native;
  if (!emoji.unified) return null;
  try {
    return emoji.unified
      .split("-")
      .map((h) => String.fromCodePoint(Number.parseInt(h, 16)))
      .join("");
  } catch {
    return null;
  }
}

/**
 * Unified Emoji / GIFs panel.
 * Emoji inserts keep composer focus; GIF send and close.
 */
export function ExpressionPanel({
  open,
  initialTab = "emoji",
  onClose,
  onEmoji,
  onGif,
  anchorRef,
}: ExpressionPanelProps) {
  const [tab, setTab] = useState<ExpressionTab>(
    initialTab === "gifs" ? "gifs" : "emoji",
  );
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [coords, setCoords] = useState<{ bottom: number; left: number } | null>(
    null,
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEmojiMartScrollbarFix(panelRef, open && tab === "emoji");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (open) setTab(initialTab === "gifs" ? "gifs" : "emoji");
  }, [open, initialTab]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = document.documentElement.getAttribute("data-theme");
    setTheme(t === "dark" ? "dark" : "light");
  }, [open]);

  useEffect(() => {
    if (!open || isMobile) return;
    function place() {
      const anchor = anchorRef?.current;
      if (!anchor) {
        setCoords({ bottom: 96, left: 16 });
        return;
      }
      const rect = anchor.getBoundingClientRect();
      const width = Math.min(360, window.innerWidth - 16);
      let left = rect.left;
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
      setCoords({
        bottom: window.innerHeight - rect.top + 8,
        left,
      });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, isMobile, anchorRef]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !panelRef.current || tab === "emoji") return;
    const focusable = panelRef.current.querySelector<HTMLElement>(
      "input, button, [tabindex]:not([tabindex='-1'])",
    );
    focusable?.focus();
  }, [open, tab]);

  if (!mounted || !open) return null;

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        // Allow scrolling inside the GIF grid on touch devices.
        if (
          (e.target as HTMLElement).closest(
            "input, textarea, [contenteditable], [role='listbox']",
          )
        ) {
          return;
        }
        e.preventDefault();
      }}
      className={cn(
        "flex flex-col overflow-hidden border border-accent-soft bg-surface shadow-[var(--shadow-lift)]",
        isMobile
          ? "fixed inset-x-0 bottom-0 z-[71] flex h-[70dvh] min-h-0 max-h-[70dvh] flex-col rounded-t-3xl"
          : "fixed z-[71] flex h-[min(420px,70vh)] min-h-0 w-[min(360px,calc(100vw-1rem))] flex-col rounded-2xl",
      )}
      style={
        isMobile
          ? undefined
          : coords
            ? { bottom: coords.bottom, left: coords.left }
            : { bottom: 96, left: 16 }
      }
    >
      <div className="flex items-center gap-1 border-b border-accent-soft/60 p-2">
        <p id={titleId} className="sr-only">
          Expressions
        </p>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
              tab === t.id
                ? "bg-accent-soft text-ink"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onClose}
          className="ml-1 rounded-lg px-2 py-1.5 text-xs text-ink-muted hover:text-ink"
        >
          Close
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-2">
        {tab === "emoji" && (
          <div className="h-full min-h-0 overflow-hidden [&_em-emoji-picker]:h-full [&_em-emoji-picker]:w-full">
            <Picker
              data={data}
              theme={theme}
              dynamicWidth
              onEmojiSelect={(emoji: { native?: string; unified?: string }) => {
                const native = emojiNative(emoji);
                if (!native) return;
                onEmoji(native);
                recordRecentEmoji(native);
              }}
              previewPosition="none"
              skinTonePosition="search"
              maxFrequentRows={2}
              perLine={8}
              locale="en"
              autoFocus={false}
            />
          </div>
        )}
        {tab === "gifs" && (
          <GifPicker
            onSelect={(gif) => {
              onGif(gif);
              onClose();
            }}
          />
        )}
      </div>
    </div>
  );

  return createPortal(
    <>
      <button
        type="button"
        aria-label="Close expressions"
        className="fixed inset-0 z-[70] cursor-default bg-transparent"
        onMouseDown={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      {panel}
    </>,
    document.body,
  );
}
