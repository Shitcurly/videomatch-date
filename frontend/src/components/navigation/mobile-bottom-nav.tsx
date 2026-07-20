"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Compass,
  LayoutDashboard,
  MessageCircle,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { APP_BOTTOM_NAV, isNavItemActive } from "@/lib/app-nav";
import { useUnreadMessageCount } from "@/providers/messages-context";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof LayoutDashboard> = {
  "/dashboard": LayoutDashboard,
  "/discover": Sparkles,
  "/messages": MessageCircle,
  "/themed-events": Users,
  "/profile": User,
  "/bookings": CalendarDays,
};

type MobileBottomNavProps = {
  className?: string;
};

export function MobileBottomNav({ className }: MobileBottomNavProps) {
  const pathname = usePathname();
  const messageUnread = useUnreadMessageCount();

  return (
    <nav
      className={cn(
        "mobile-bottom-nav glass-panel border-t border-accent-soft/60",
        className,
      )}
      aria-label="Primary"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around gap-0.5 px-1">
        {APP_BOTTOM_NAV.map((item) => {
          const active = isNavItemActive(pathname, item.href);
          const Icon = ICONS[item.href] ?? Compass;
          const showBadge = item.href === "/messages" && messageUnread > 0;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={cn(
                  "relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium",
                  "transition-all duration-300 ease-[var(--ease-premium)]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                  "active:scale-[0.97] motion-reduce:active:scale-100",
                  active
                    ? "bg-accent-soft/45 text-ink"
                    : "text-ink-muted hover:bg-accent-soft/25 hover:text-ink",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={20} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                <span className="truncate">{item.label}</span>
                {showBadge && (
                  <span className="absolute right-2 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-semibold text-[var(--accent-fg,#1a1614)]">
                    {messageUnread > 9 ? "9+" : messageUnread}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
