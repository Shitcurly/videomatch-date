"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import data from "@emoji-mart/data";
import { recordRecentEmoji } from "@/lib/emoji-storage";
import { cn } from "@/lib/utils";

const Picker = dynamic(() => import("@emoji-mart/react"), { ssr: false });

type EmojiPickerPopoverProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (emoji: string) => void;
  align?: "start" | "end";
  className?: string;
};

export function EmojiPickerPopover({
  open,
  onClose,
  onSelect,
  align = "start",
  className,
}: EmojiPickerPopoverProps) {
  const [theme, setTheme] = useState<"light" | "dark" | "auto">("auto");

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

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        className="fixed inset-0 z-40 cursor-default"
        onClick={onClose}
      />
      <div
        className={cn(
          "absolute bottom-full z-50 mb-2 overflow-hidden rounded-2xl border border-accent-soft shadow-[var(--shadow-lift)]",
          align === "end" ? "right-0" : "left-0",
          className,
        )}
      >
        <Picker
          data={data}
          theme={theme}
          onEmojiSelect={(emoji: { native: string }) => {
            onSelect(emoji.native);
            recordRecentEmoji(emoji.native);
            onClose();
          }}
          previewPosition="none"
          skinTonePosition="search"
          maxFrequentRows={2}
          locale="en"
        />
      </div>
    </>
  );
}
