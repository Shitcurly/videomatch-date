"use client";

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
        className="absolute inset-0 bg-[var(--overlay-ink)]"
        aria-label={`Close ${title}`}
        onClick={onClose}
      />
      <div
        className={cn(
          "absolute overflow-y-auto bg-surface shadow-[var(--shadow-lift)]",
          "max-lg:inset-x-0 bottom-0 max-h-[85vh] rounded-t-3xl p-4",
          "lg:top-0 right-0 h-full w-full max-w-sm border-l border-accent-soft p-4",
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-ink-muted hover:text-ink lg:hidden"
            aria-label="Close"
          >
            Done
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
