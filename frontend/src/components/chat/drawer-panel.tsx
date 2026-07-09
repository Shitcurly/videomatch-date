"use client";

import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function DrawerPanel({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--overlay-ink)] backdrop-blur-[2px]"
        aria-label={`Close ${title}`}
        onClick={onClose}
      />

      {/* Mobile: bottom sheet hugging content. Desktop: compact floating panel. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-panel-title"
        className={cn(
          "glass-panel absolute flex max-h-[min(88dvh,100%)] w-full flex-col overflow-hidden shadow-[var(--shadow-lift)]",
          "inset-x-0 bottom-0 rounded-t-3xl border border-accent-soft/60",
          "lg:inset-x-auto lg:bottom-auto lg:right-6 lg:top-24 lg:max-h-[min(28rem,calc(100dvh-7rem))] lg:w-[min(100%,24rem)] lg:rounded-2xl",
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-accent-soft/50 px-4 py-3.5">
          <h2 id="drawer-panel-title" className="font-display text-lg text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-accent-soft/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Close"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
          {children}
        </div>
      </div>
    </div>
  );
}
