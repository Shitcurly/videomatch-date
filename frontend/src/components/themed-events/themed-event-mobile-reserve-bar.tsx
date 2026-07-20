"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ThemedEventMobileReserveBarProps = {
  title: string;
  subtitle: string;
  actionLabel: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Float above the app bottom nav (signed-in shell) */
  aboveBottomNav?: boolean;
};

export function ThemedEventMobileReserveBar({
  title,
  subtitle,
  actionLabel,
  href,
  onClick,
  disabled = false,
  aboveBottomNav = false,
}: ThemedEventMobileReserveBarProps) {
  const action = href ? (
    <Link href={href} className="shrink-0">
      <Button size="lg" disabled={disabled}>
        {actionLabel}
      </Button>
    </Link>
  ) : (
    <Button
      className="shrink-0"
      size="lg"
      disabled={disabled}
      onClick={onClick}
    >
      {actionLabel}
    </Button>
  );

  return (
    <div
      className={cn(
        "fixed inset-x-0 z-30 md:hidden",
        aboveBottomNav
          ? "bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))]"
          : "bottom-0",
      )}
    >
      <div
        className={cn(
          "glass-panel border-t border-accent-soft/60 px-4 py-3",
          !aboveBottomNav &&
            "pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]",
        )}
      >
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{title}</p>
            <p className="truncate text-xs text-ink-muted">{subtitle}</p>
          </div>
          {action}
        </div>
      </div>
    </div>
  );
}
