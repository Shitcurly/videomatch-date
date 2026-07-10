"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, BellRing, X } from "lucide-react";
import { useNotifications } from "@/providers/notification-provider";
import {
  pushState,
  pushSupported,
  subscribeToPush,
  type PushState,
} from "@/lib/push";
import {
  formatNotificationTime,
  notificationIcon,
  OPEN_NOTIFICATIONS_EVENT,
  type InboxNotification,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MenuSurface } from "@/components/ui/select";

export function NotificationBell() {
  const { inbox, unreadCount, loading, markRead, markAllRead, remove, clearAll } =
    useNotifications();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Let other chrome (e.g. the account menu) open this panel without reaching
  // into the DOM.
  useEffect(() => {
    const openPanel = () => setOpen(true);
    window.addEventListener(OPEN_NOTIFICATIONS_EVENT, openPanel);
    return () => window.removeEventListener(OPEN_NOTIFICATIONS_EVENT, openPanel);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleOpenItem(notification: InboxNotification) {
    if (!notification.read_at) {
      await markRead(notification.id);
    }
    setOpen(false);
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative rounded-full p-2 text-ink-muted transition-all",
          "hover:bg-accent-soft/50 hover:text-ink",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          open && "bg-accent-soft/50 text-ink",
        )}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-[var(--accent-fg,#1a1614)]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-full z-50 mt-2 w-[min(100vw-2rem,22rem)]"
          >
            <MenuSurface role="dialog" aria-label="Notifications">
              <div className="flex items-center justify-between border-b border-accent-soft/50 px-4 py-3">
                <p className="text-sm font-medium text-ink">Notifications</p>
                <div className="flex items-center gap-3">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllRead()}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                  {inbox.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void clearAll()}
                      className="text-xs font-medium text-ink-muted hover:text-danger hover:underline"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              <PushOptIn />

              <div className="max-h-80 overflow-y-auto scrollbar-none">
                {loading && inbox.length === 0 && (
                  <p className="px-4 py-6 text-center text-sm text-ink-muted">Loading…</p>
                )}

                {!loading && inbox.length === 0 && (
                  <p className="px-4 py-8 text-center text-sm text-ink-muted">
                    You&apos;re all caught up.
                  </p>
                )}

                {inbox.map((notification) => (
                  <NotificationRow
                    key={notification.id}
                    notification={notification}
                    onOpen={() => void handleOpenItem(notification)}
                    onDelete={() => void remove(notification.id)}
                  />
                ))}
              </div>

              {inbox.length > 0 && (
                <div className="border-t border-accent-soft/50 px-4 py-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setOpen(false)}
                  >
                    Close
                  </Button>
                </div>
              )}
            </MenuSurface>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PushOptIn() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setState(pushSupported() ? pushState() : "unsupported");
  }, []);

  if (state === null || state === "unsupported" || state === "granted") {
    return null;
  }

  async function enable() {
    setBusy(true);
    try {
      const ok = await subscribeToPush();
      setState(ok ? "granted" : pushState());
    } finally {
      setBusy(false);
    }
  }

  if (state === "denied") {
    return (
      <p className="border-b border-accent-soft/60 px-4 py-2.5 text-[11px] text-ink-muted">
        Browser notifications are blocked. Enable them in your browser settings.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void enable()}
      disabled={busy}
      className="flex w-full items-center gap-2 border-b border-accent-soft/60 px-4 py-2.5 text-left text-xs font-medium text-accent hover:bg-accent-soft/20 disabled:opacity-60"
    >
      <BellRing size={14} />
      {busy ? "Enabling…" : "Enable browser notifications"}
    </button>
  );
}

function NotificationRow({
  notification,
  onOpen,
  onDelete,
}: {
  notification: InboxNotification;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const content = (
    <div
      className={cn(
        "flex gap-3 px-4 py-3 pr-9 transition-colors hover:bg-accent-soft/30",
        !notification.read_at && "bg-accent-soft/15",
      )}
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted-fill text-sm">
        {notificationIcon(notification.type)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-ink">{notification.title}</p>
          <span className="shrink-0 text-[10px] text-ink-muted">
            {formatNotificationTime(notification.created_at)}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
          {notification.body}
        </p>
      </div>
      {!notification.read_at && (
        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
      )}
    </div>
  );

  return (
    <div className="group relative">
      {notification.href ? (
        <Link href={notification.href} onClick={onOpen} className="block">
          {content}
        </Link>
      ) : (
        <button type="button" onClick={onOpen} className="block w-full text-left">
          {content}
        </button>
      )}
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete notification"
        className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-ink-muted opacity-0 transition hover:bg-accent-soft/60 hover:text-danger focus:opacity-100 focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100"
      >
        <X size={13} />
      </button>
    </div>
  );
}
