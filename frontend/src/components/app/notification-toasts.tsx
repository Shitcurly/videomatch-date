"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useNotifications } from "@/providers/notification-provider";
import { notificationIcon } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const TOAST_TTL_MS = 6000;

export function NotificationToasts() {
  const { toasts, dismissToast } = useNotifications();

  return (
    <div className="pointer-events-none fixed z-50 flex w-full max-w-sm flex-col gap-2 px-4 max-md:bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] max-md:left-0 max-md:right-0 max-md:mx-auto bottom-4 right-4 sm:px-0">
      <AnimatePresence mode="popLayout">
        {toasts.slice(0, 3).map((n) => (
          <ToastItem key={n.toastKey} notification={n} onDismiss={dismissToast} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({
  notification,
  onDismiss,
}: {
  notification: {
    toastKey: string;
    type: "match" | "meet_link" | "message" | "interest" | "support" | "reaction" | "event_reminder";
    title: string;
    body: string;
    href?: string | null;
  };
  onDismiss: (toastKey: string) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(notification.toastKey), TOAST_TTL_MS);
    return () => window.clearTimeout(timer);
  }, [notification.toastKey, onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.98 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "pointer-events-auto rounded-2xl border border-accent-soft bg-surface/95 p-4 shadow-[var(--shadow-lift)] backdrop-blur-md",
        notification.type === "match" && "border-sage/40",
        notification.type === "meet_link" && "border-accent/40",
        notification.type === "interest" && "border-sky/40",
        notification.type === "reaction" && "border-accent/30",
        notification.type === "event_reminder" && "border-sage/30",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted-fill text-sm">
          {notificationIcon(notification.type)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-ink">{notification.title}</p>
            <button
              type="button"
              onClick={() => onDismiss(notification.toastKey)}
              className="shrink-0 text-ink-muted hover:text-ink"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{notification.body}</p>
          {notification.href && (
            <Link
              href={notification.href}
              onClick={() => onDismiss(notification.toastKey)}
              className="mt-2 inline-block text-xs font-medium text-accent hover:underline"
            >
              Open
            </Link>
          )}
        </div>
      </div>
      <motion.div
        className="mt-3 h-0.5 rounded-full bg-accent-soft"
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: TOAST_TTL_MS / 1000, ease: "linear" }}
        style={{ transformOrigin: "left center" }}
      />
    </motion.div>
  );
}
