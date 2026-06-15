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
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof LayoutDashboard> = {
  "/dashboard": LayoutDashboard,
  "/discover": Sparkles,
  "/messages": MessageCircle,
  "/salons": Users,
  "/profile": User,
  "/bookings": CalendarDays,
};

type MobileBottomNavProps = {
  className?: string;
};

export function MobileBottomNav({ className }: MobileBottomNavProps) {
  const pathname = usePathname();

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
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                  active ? "text-ink" : "text-ink-muted hover:text-ink",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={20} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
