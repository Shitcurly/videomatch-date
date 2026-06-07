"use client";

import Link from "next/link";
import { X } from "lucide-react";
import type { AppNotification } from "@/hooks/use-user-notifications";
import { cn } from "@/lib/utils";

export function NotificationToasts({
  notifications,
  onDismiss,
}: {
  notifications: AppNotification[];
  onDismiss: (id: string) => void;
}) {
  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {notifications.slice(0, 3).map((n) => (
        <div
          key={n.id}
          className={cn(
            "rounded-2xl border border-accent-soft bg-surface/95 p-4 shadow-[var(--shadow-lift)] backdrop-blur-md",
            n.type === "match" && "border-sage/40",
            n.type === "meet_link" && "border-accent/40",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">{n.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{n.body}</p>
              {n.href && (
                <Link href={n.href} className="mt-2 inline-block text-xs font-medium text-accent hover:underline">
                  Open
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(n.id)}
              className="shrink-0 text-ink-muted hover:text-ink"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
