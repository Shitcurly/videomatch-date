"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  ChevronDown,
  LogOut,
  MessageCircle,
  Settings,
  Sparkles,
  User,
  UserPen,
  type LucideIcon,
} from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Badge } from "@/components/ui/badge";
import { MenuSurface } from "@/components/ui/select";
import { signOut } from "@/lib/auth";
import { mediaUrl } from "@/lib/media-url";
import { OPEN_NOTIFICATIONS_EVENT } from "@/lib/notifications";
import { subscribePrivateChannel } from "@/lib/echo-subscriptions";
import { useSession } from "@/providers/session-provider";
import { useNotifications } from "@/providers/notification-provider";
import { cn } from "@/lib/utils";

type UserMenuProps = {
  completionPercent?: number;
  messageUnread?: number;
  className?: string;
};

export function UserMenu({
  completionPercent,
  messageUnread = 0,
  className,
}: UserMenuProps) {
  const { user } = useSession();
  const { unreadCount: notificationUnread } = useNotifications();
  const [open, setOpen] = useState(false);
  // The avatar comes from the session (/auth/me) so we don't refetch on every
  // navigation. This override only holds a fresher URL pushed by the realtime
  // "main photo changed" event, so the nav updates without a reload or fetch.
  const [avatarOverride, setAvatarOverride] = useState<string | null>(null);
  const avatarUrl = avatarOverride ?? user?.avatar_url ?? null;
  const panelRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const focusMenuItem = useCallback((index: number) => {
    const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    if (!items || items.length === 0) return;
    const clamped = ((index % items.length) + items.length) % items.length;
    items[clamped]?.focus();
  }, []);

  // Roving focus between menu items, per the menu/menuitem ARIA pattern.
  const onMenuKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const items = Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
      );
      if (items.length === 0) return;
      const current = items.indexOf(document.activeElement as HTMLElement);
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          focusMenuItem(current + 1);
          break;
        case "ArrowUp":
          event.preventDefault();
          focusMenuItem(current - 1);
          break;
        case "Home":
          event.preventDefault();
          focusMenuItem(0);
          break;
        case "End":
          event.preventDefault();
          focusMenuItem(items.length - 1);
          break;
        default:
          break;
      }
    },
    [focusMenuItem],
  );

  // Move focus into the menu when it opens (keyboard users land on the first item).
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => focusMenuItem(0));
    return () => cancelAnimationFrame(raf);
  }, [open, focusMenuItem]);

  // Keep the nav avatar in sync when the user's main photo changes (new upload
  // or a different photo set as main), even across tabs/devices. The event
  // payload carries the new URL, so no follow-up fetch is needed.
  useEffect(() => {
    const id = user?.id;
    if (!id) return;
    return subscribePrivateChannel(`user.${id}`, "photo.main_changed", (payload) => {
      const url = (payload as { avatar_url?: string | null })?.avatar_url ?? null;
      setAvatarOverride(url);
    });
  }, [user?.id]);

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

  if (!user) return null;

  const displayName = user.first_name?.trim() || user.name;
  const isPremium = user.membership_tier === "atelier";
  const totalBadge =
    notificationUnread + messageUnread > 0
      ? Math.min(notificationUnread + messageUnread, 99)
      : 0;

  const menuItems: Array<{
    href?: string;
    label: string;
    icon: LucideIcon;
    badge?: string;
    onClick?: () => void;
  }> = [
    {
      href: "/profile",
      label: "Profile",
      icon: User,
      badge: completionPercent !== undefined && completionPercent < 100
        ? `${completionPercent}%`
        : undefined,
    },
    {
      href: "/profile",
      label: "Edit profile",
      icon: UserPen,
    },
    {
      href: "/settings/membership",
      label: "Membership",
      icon: Sparkles,
      badge: isPremium ? "Atelier" : user.membership_tier_label,
    },
    {
      href: "/settings",
      label: "Settings",
      icon: Settings,
    },
    {
      href: "/messages",
      label: "Messages",
      icon: MessageCircle,
      badge: messageUnread > 0 ? String(messageUnread > 9 ? "9+" : messageUnread) : undefined,
    },
    {
      href: "#notifications",
      label: "Notifications",
      icon: Bell,
      badge:
        notificationUnread > 0
          ? String(notificationUnread > 9 ? "9+" : notificationUnread)
          : undefined,
      onClick: () => {
        setOpen(false);
        window.dispatchEvent(new CustomEvent(OPEN_NOTIFICATIONS_EVENT));
      },
    },
  ];

  return (
    <div className={cn("relative", className)} ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2 sm:pr-3",
          "transition-all duration-300 ease-[var(--ease-premium)]",
          "hover:bg-accent-soft/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
          open && "bg-accent-soft/50",
        )}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${displayName}`}
      >
        <UserAvatar
          src={mediaUrl(avatarUrl)}
          name={displayName}
          size="sm"
          online
          className="ring-2 ring-surface shadow-[var(--shadow-soft)]"
        />
        <span className="hidden max-w-[7rem] truncate text-sm font-medium text-ink sm:inline">
          {displayName}
        </span>
        <ChevronDown
          size={14}
          className={cn(
            "hidden text-ink-muted transition-transform duration-300 sm:block",
            open && "rotate-180",
          )}
          aria-hidden
        />
        {totalBadge > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-[var(--accent-fg,#1a1614)] sm:hidden">
            {totalBadge > 9 ? "9+" : totalBadge}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            onKeyDown={onMenuKeyDown}
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-full z-50 mt-2 w-[min(100vw-2rem,18rem)]"
          >
            <MenuSurface aria-label="Account">
            <div className="border-b border-accent-soft/50 bg-gradient-to-br from-accent-soft/25 to-transparent px-4 py-4">
              <div className="flex items-center gap-3">
                <UserAvatar
                  src={mediaUrl(avatarUrl)}
                  name={displayName}
                  size="md"
                  online
                />
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{displayName}</p>
                  <p className="truncate text-xs text-ink-muted">{user.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge variant={isPremium ? "accent" : "muted"}>
                      {user.membership_tier_label}
                    </Badge>
                    {completionPercent !== undefined && completionPercent < 100 && (
                      <Badge variant="muted">Profile {completionPercent}%</Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="py-1.5">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const content = (
                  <>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft/40 text-ink-muted">
                      <Icon size={15} aria-hidden />
                    </span>
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.badge && (
                      <span className="rounded-full bg-accent-soft/70 px-2 py-0.5 text-[10px] font-medium text-ink">
                        {item.badge}
                      </span>
                    )}
                  </>
                );

                const rowClass = cn(
                  "mx-1.5 flex min-h-10 items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm text-ink",
                  "transition-colors hover:bg-accent-soft/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                );

                if (item.onClick) {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      className={rowClass + " w-[calc(100%-0.75rem)]"}
                      onClick={item.onClick}
                    >
                      {content}
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.label}
                    href={item.href ?? "#"}
                    role="menuitem"
                    className={rowClass}
                    onClick={() => setOpen(false)}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-accent-soft/50 p-1.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  void signOut();
                }}
                className={cn(
                  "flex min-h-10 w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm text-ink-muted",
                  "transition-colors hover:bg-danger/10 hover:text-danger",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                )}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
                  <LogOut size={15} aria-hidden />
                </span>
                Sign out
              </button>
            </div>
            </MenuSurface>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
