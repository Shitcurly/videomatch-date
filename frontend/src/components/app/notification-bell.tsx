"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, BellRing, CheckCheck, X } from "lucide-react";
import { useNotifications } from "@/providers/notification-provider";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  notificationApiSupported,
  pushState,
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
import { MenuSurface } from "@/components/ui/select";

export function NotificationBell() {
  const { inbox, unreadCount, loading, markRead, markAllRead, remove, clearAll } =
    useNotifications();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const reduceMotion = useReducedMotion();

  useEffect(() => setMounted(true), []);

  // Let other chrome (e.g. the account menu) open this panel without reaching
  // into the DOM.
  useEffect(() => {
    const openPanel = () => setOpen(true);
    window.addEventListener(OPEN_NOTIFICATIONS_EVENT, openPanel);
    return () => window.removeEventListener(OPEN_NOTIFICATIONS_EVENT, openPanel);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);

    // On mobile the sheet renders in a portal-like fixed overlay outside the
    // trigger's box, so its own backdrop handles dismissal instead.
    function onPointerDown(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    }
    if (!isMobile) document.addEventListener("mousedown", onPointerDown);

    // Lock background scroll while the mobile sheet is up.
    const prevOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, isMobile]);

  async function handleOpenItem(notification: InboxNotification) {
    if (!notification.read_at) {
      await markRead(notification.id);
    }
    setOpen(false);
  }

  const body = (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-accent-soft/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <p className="font-display text-base text-ink sm:text-sm sm:font-medium">
            Notifications
          </p>
          {unreadCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-[var(--accent-fg,#1a1614)]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-accent hover:bg-accent-soft/40"
            >
              <CheckCheck size={13} aria-hidden />
              Mark all read
            </button>
          )}
          {inbox.length > 0 && (
            <button
              type="button"
              onClick={() => void clearAll()}
              className="rounded-full px-2 py-1 text-xs font-medium text-ink-muted hover:bg-danger/10 hover:text-danger"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      <PushOptIn />

      <div
        className={cn(
          "overflow-y-auto scrollbar-none",
          isMobile ? "max-h-[60dvh]" : "max-h-80",
        )}
      >
        {loading && inbox.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-ink-muted">Loading…</p>
        )}

        {!loading && inbox.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft/40 text-accent">
              <Bell size={22} aria-hidden />
            </span>
            <div>
              <p className="text-sm font-medium text-ink">You&apos;re all caught up</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                New matches and messages will show up here.
              </p>
            </div>
          </div>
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
    </>
  );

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

      {/* Desktop: dropdown anchored to the bell. */}
      <AnimatePresence>
        {open && !isMobile && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-full z-50 mt-2 w-[min(100vw-2rem,22rem)]"
          >
            <MenuSurface role="dialog" aria-label="Notifications">
              {body}
            </MenuSurface>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile: bottom sheet portaled to <body> so it clears the sticky
          header's stacking context and covers the fixed bottom nav. */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && isMobile && (
              <div className="fixed inset-0 z-[60] md:hidden" role="presentation">
                <motion.button
                  type="button"
                  className="absolute inset-0 bg-black/45 backdrop-blur-sm"
                  aria-label="Close notifications"
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                />
                <motion.div
                  role="dialog"
                  aria-label="Notifications"
                  className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col overflow-hidden rounded-t-[1.75rem] border-t border-accent-soft/60 bg-surface/98 shadow-[var(--shadow-lift)] backdrop-blur-md safe-area-inset-b"
                  initial={reduceMotion ? { opacity: 0 } : { y: "100%" }}
                  animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { y: "100%" }}
                  transition={{ type: "spring", damping: 32, stiffness: 340, mass: 0.9 }}
                  drag={reduceMotion ? false : "y"}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0, bottom: 0.4 }}
                  onDragEnd={(_, info) => {
                    if (info.offset.y > 120 || info.velocity.y > 700) setOpen(false);
                  }}
                >
                  <div className="flex justify-center pt-3" aria-hidden>
                    <span className="h-1.5 w-11 rounded-full bg-ink/15" />
                  </div>
                  {body}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}

function PushOptIn() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setState(notificationApiSupported() ? pushState() : "unsupported");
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
      <p className="border-b border-accent-soft/60 px-4 py-2.5 text-[11px] leading-relaxed text-ink-muted">
        System notifications are blocked. Allow them in your browser site
        settings so you can see new messages when you&apos;re in another tab or
        app.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void enable()}
      disabled={busy}
      className="flex w-full items-start gap-2.5 border-b border-accent-soft/60 px-4 py-3 text-left hover:bg-accent-soft/20 disabled:opacity-60"
    >
      <BellRing size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-accent">
          {busy ? "Enabling…" : "Enable system notifications"}
        </span>
        <span className="mt-0.5 block text-[11px] font-normal leading-relaxed text-ink-muted">
          Get alerts for messages and matches even when you&apos;re on another
          page or app.
        </span>
      </span>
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
