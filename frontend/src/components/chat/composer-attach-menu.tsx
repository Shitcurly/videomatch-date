"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ImagePlus, Mic, Plus, Video } from "lucide-react";
import { MenuSurface } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function ComposerAttachMenu({
  disabled,
  onPickPhoto,
  onStartVoice,
  onVideoChat,
}: {
  disabled?: boolean;
  onPickPhoto: () => void;
  onStartVoice: () => void;
  onVideoChat: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function pick(fn: () => void) {
    setOpen(false);
    fn();
  }

  const items = [
    { label: "Photo", icon: ImagePlus, onClick: onPickPhoto },
    { label: "Voice message", icon: Mic, onClick: onStartVoice },
    { label: "Video chat", icon: Video, onClick: onVideoChat },
  ] as const;

  return (
    <div className="relative shrink-0 self-end" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        aria-label="Attach or more"
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "flex h-11 w-11 items-center justify-center rounded-xl border border-accent-soft text-ink-muted transition-all",
          "hover:bg-accent-soft/40 hover:text-ink disabled:opacity-50",
          open && "border-accent bg-accent-soft/45 text-ink",
        )}
      >
        <Plus
          size={20}
          className={cn("transition-transform duration-200", open && "rotate-45")}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute bottom-full left-0 z-50 mb-2 w-52"
          >
            <MenuSurface aria-label="Attach">
              <div className="p-1.5">
                {items.map(({ label, icon: Icon, onClick }) => (
                  <button
                    key={label}
                    type="button"
                    role="menuitem"
                    onClick={() => pick(onClick)}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-sm text-ink transition-colors hover:bg-accent-soft/45"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft/45 text-ink-muted">
                      <Icon size={15} aria-hidden />
                    </span>
                    {label}
                  </button>
                ))}
              </div>
            </MenuSurface>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
