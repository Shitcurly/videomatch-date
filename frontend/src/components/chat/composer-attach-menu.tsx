"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Plus, Video } from "lucide-react";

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
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function pick(fn: () => void) {
    setOpen(false);
    fn();
  }

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        aria-label="Attach or more"
        aria-expanded={open}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent-soft text-ink-muted transition-colors hover:bg-accent-soft/40 hover:text-ink disabled:opacity-50"
      >
        <Plus size={20} />
      </button>

      {open && (
        <div className="absolute bottom-full left-0 z-50 mb-2 w-48 overflow-hidden rounded-2xl border border-accent-soft bg-surface p-1.5 shadow-[var(--shadow-lift)]">
          <button
            type="button"
            onClick={() => pick(onPickPhoto)}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-accent-soft/40"
          >
            <ImagePlus size={16} className="text-ink-muted" />
            Photo
          </button>
          <button
            type="button"
            onClick={() => pick(onStartVoice)}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-accent-soft/40"
          >
            <Mic size={16} className="text-ink-muted" />
            Voice message
          </button>
          <button
            type="button"
            onClick={() => pick(onVideoChat)}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-accent-soft/40"
          >
            <Video size={16} className="text-ink-muted" />
            Video chat
          </button>
        </div>
      )}
    </div>
  );
}
