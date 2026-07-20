"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CalendarDays,
  ChevronRight,
  Heart,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  MessageCircle,
  Settings,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Badge } from "@/components/ui/badge";
import { signOut } from "@/lib/auth";
import { api } from "@/lib/api";
import { APP_NAV, isNavItemActive } from "@/lib/app-nav";
import { mediaUrl } from "@/lib/media-url";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

type MobileAppDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  completionPercent?: number;
  messageUnread?: number;
};

const NAV_ICONS: Record<string, LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/discover": Sparkles,
  "/matches": Heart,
  "/messages": MessageCircle,
  "/themed-events": Users,
  "/bookings": CalendarDays,
  "/profile": User,
  "/settings": Settings,
};

export function MobileAppDrawer({
  open,
  onOpenChange,
  completionPercent,
  messageUnread = 0,
}: MobileAppDrawerProps) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const { user } = useSession();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  useEffect(() => {
    if (!user) return;
    api
      .getProfile()
      .then((r) => setAvatarUrl(r.data.profile?.avatar_url ?? null))
      .catch(() => setAvatarUrl(null));
  }, [user?.id]);

  useEffect(() => {
    if (!open) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus({ preventScroll: true });

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  const displayName = user?.first_name?.trim() || user?.name || "Account";

  return (
    <>
      <button
        type="button"
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-accent-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
        onClick={() => onOpenChange(!open)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="app-mobile-drawer"
      >
        <MenuGlyph open={open} />
        {!open && messageUnread > 0 && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-canvas" />
        )}
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div className="fixed inset-0 z-[60] md:hidden" role="presentation">
            <motion.button
              type="button"
              className="absolute inset-0 bg-black/45 backdrop-blur-sm"
              aria-label="Close menu"
              onClick={() => onOpenChange(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            />

            <motion.div
              id="app-mobile-drawer"
              ref={panelRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label="App navigation"
              className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-[1.75rem] glass-panel border-t border-accent-soft/60 shadow-[var(--shadow-lift)] safe-area-inset-b focus:outline-none"
              initial={reduceMotion ? { opacity: 0 } : { y: "100%" }}
              animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { y: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 340, mass: 0.9 }}
              drag={reduceMotion ? false : "y"}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.4 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 120 || info.velocity.y > 700) onOpenChange(false);
              }}
            >
              {/* Grab handle */}
              <div className="flex justify-center pt-3" aria-hidden>
                <span className="h-1.5 w-11 rounded-full bg-ink/15" />
              </div>

              {/* Identity header */}
              <div className="flex items-center gap-3 px-5 pb-4 pt-3">
                {user && (
                  <UserAvatar
                    src={mediaUrl(avatarUrl)}
                    name={displayName}
                    size="md"
                    online
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg leading-tight text-ink">
                    {displayName}
                  </p>
                  {user?.email && (
                    <p className="truncate text-xs text-ink-muted">{user.email}</p>
                  )}
                </div>
                {user && (
                  <Badge
                    variant={user.membership_tier === "atelier" ? "accent" : "muted"}
                  >
                    {user.membership_tier_label}
                  </Badge>
                )}
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-accent-soft/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  aria-label="Close menu"
                >
                  <X size={18} aria-hidden />
                </button>
              </div>

              {/* Nav */}
              <nav
                className="scrollbar-none flex-1 overflow-y-auto px-3 pb-2"
                aria-label="Primary"
              >
                <ul className="flex flex-col gap-0.5">
                  {APP_NAV.map((item) => {
                    const active = isNavItemActive(pathname, item.href);
                    const Icon = NAV_ICONS[item.href] ?? Sparkles;
                    const unread = item.href === "/messages" && messageUnread > 0;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => onOpenChange(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group flex min-h-12 items-center gap-3.5 rounded-2xl px-3 text-[15px] transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                            active
                              ? "bg-accent-soft/55 font-medium text-ink"
                              : "text-ink-muted hover:bg-accent-soft/30 hover:text-ink",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                              active
                                ? "bg-accent text-[var(--accent-fg,#1a1614)]"
                                : "bg-accent-soft/45 text-ink-muted group-hover:text-ink",
                            )}
                          >
                            <Icon size={18} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                          </span>
                          <span className="flex-1">{item.label}</span>
                          {unread && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-[var(--accent-fg,#1a1614)]">
                              {messageUnread > 9 ? "9+" : messageUnread}
                            </span>
                          )}
                          <ChevronRight
                            size={16}
                            className={cn(
                              "shrink-0 text-ink/25 transition-transform",
                              active
                                ? "text-accent"
                                : "group-hover:translate-x-0.5 group-hover:text-ink-muted",
                            )}
                            aria-hidden
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Footer */}
              <div className="border-t border-accent-soft/50 px-5 py-4">
                {completionPercent !== undefined && (
                  <div className="mb-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-ink-muted">Profile</span>
                      <span className="font-medium text-ink">{completionPercent}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-progress-track">
                      <div
                        className="h-full rounded-full bg-progress-fill transition-all duration-700"
                        style={{ width: `${completionPercent}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between rounded-2xl bg-accent-soft/25 px-4 py-2.5">
                  <span className="text-sm text-ink">Appearance</span>
                  <ThemeToggle />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    void signOut();
                  }}
                  className={cn(
                    "mt-2 flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 text-left text-sm font-medium text-ink-muted transition-colors",
                    "hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  )}
                >
                  <LogOut size={17} aria-hidden />
                  Sign out
                </button>
              </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

/** Menu ↔ close glyph that morphs its two bars into an X. */
function MenuGlyph({ open }: { open: boolean }) {
  return (
    <span className="relative block h-4 w-5" aria-hidden>
      <span
        className={cn(
          "absolute left-0 h-0.5 w-5 rounded-full bg-current transition-all duration-300 ease-[var(--ease-premium)]",
          open ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0.5",
        )}
      />
      <span
        className={cn(
          "absolute left-0 h-0.5 w-5 rounded-full bg-current transition-all duration-300 ease-[var(--ease-premium)]",
          open ? "top-1/2 -translate-y-1/2 -rotate-45" : "bottom-0.5",
        )}
      />
    </span>
  );
}
