"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import data from "@emoji-mart/data";
import { recordRecentEmoji } from "@/lib/emoji-storage";
import { cn } from "@/lib/utils";
import { useEmojiMartScrollbarFix } from "@/hooks/use-emoji-mart-scrollbar-fix";

const Picker = dynamic(() => import("@emoji-mart/react"), { ssr: false });

const PICKER_WIDTH = 352;
const PICKER_HEIGHT = 420;

type EmojiPickerPopoverProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (emoji: string) => void;
  align?: "start" | "end";
  className?: string;
};

/**
 * Portals to document.body so overflow:hidden ancestors (thread GlassPanel,
 * message list, profile rail) cannot clip the picker into a thin strip.
 */
export function EmojiPickerPopover({
  open,
  onClose,
  onSelect,
  align = "start",
  className,
}: EmojiPickerPopoverProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const pickerShellRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "auto">("auto");
  const [coords, setCoords] = useState<
    { top: number; left: number; width: number; height: number } | null
  >(null);

  useEmojiMartScrollbarFix(pickerShellRef, open);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const el = document.documentElement;
    const update = () => {
      const t = el.getAttribute("data-theme");
      setTheme(t === "dark" ? "dark" : "light");
    };
    update();

    const observer = new MutationObserver(update);
    observer.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, [open]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }

    function place() {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width = Math.min(PICKER_WIDTH, window.innerWidth - 16);
      const height = Math.min(PICKER_HEIGHT, window.innerHeight - 16);

      let left =
        align === "end" ? rect.right - width : rect.left;
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

      let top = rect.top - height - 8;
      if (top < 8) {
        top = Math.min(rect.bottom + 8, window.innerHeight - height - 8);
      }

      setCoords({ top, left, width, height });
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <>
      {/* Sizes to the relative trigger wrapper for anchor measurement */}
      <div
        ref={anchorRef}
        className="pointer-events-none absolute inset-0"
        aria-hidden
      />

      {mounted &&
        open &&
        coords &&
        createPortal(
          <div className="contents" role="presentation">
            <button
              type="button"
              aria-label="Close emoji picker"
              className="fixed inset-0 z-[70] cursor-default bg-transparent"
              onClick={onClose}
            />
            <div
              ref={pickerShellRef}
              className={cn(
                "fixed z-[71] overflow-hidden rounded-2xl border border-accent-soft bg-surface shadow-[var(--shadow-lift)] [&_em-emoji-picker]:h-full [&_em-emoji-picker]:w-full",
                className,
              )}
              style={{
                top: coords.top,
                left: coords.left,
                width: coords.width,
                height: coords.height,
              }}
            >
              <Picker
                data={data}
                theme={theme}
                dynamicWidth
                onEmojiSelect={(emoji: { native: string }) => {
                  onSelect(emoji.native);
                  recordRecentEmoji(emoji.native);
                  onClose();
                }}
                previewPosition="none"
                skinTonePosition="search"
                maxFrequentRows={2}
                perLine={8}
                locale="en"
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
