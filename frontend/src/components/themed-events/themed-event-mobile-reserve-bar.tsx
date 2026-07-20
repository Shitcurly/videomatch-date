"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ThemedEventReserveBarProps = {
  title: string;
  subtitle: string;
  actionLabel: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Float above the app bottom nav (signed-in mobile shell) */
  aboveBottomNav?: boolean;
  className?: string;
};

/**
 * Always-visible reserve CTA. Fixed to the viewport bottom so users can reserve
 * without scrolling to find a card button.
 */
export function ThemedEventReserveBar({
  title,
  subtitle,
  actionLabel,
  href,
  onClick,
  disabled = false,
  aboveBottomNav = false,
  className,
}: ThemedEventReserveBarProps) {
  const action = href ? (
    <Link href={href} className="shrink-0">
      <Button size="lg" disabled={disabled} className="min-w-[8.5rem]">
        {actionLabel}
      </Button>
    </Link>
  ) : (
    <Button
      className="min-w-[8.5rem] shrink-0"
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
        "pointer-events-none fixed inset-x-0 z-30",
        aboveBottomNav
          ? "bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))]"
          : "bottom-0",
        className,
      )}
    >
      <div
        className={cn(
          "pointer-events-auto border-t border-accent-soft/60 bg-surface/95 px-4 py-3 shadow-[var(--shadow-lift)] backdrop-blur-md",
          "md:border md:border-accent-soft/50 md:bg-surface/90",
          !aboveBottomNav &&
            "pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:pb-3",
        )}
      >
        <div className="mx-auto flex max-w-5xl items-center gap-3 md:gap-4">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base text-ink sm:text-lg">
              {title}
            </p>
            <p className="mt-0.5 truncate text-xs text-ink-muted sm:text-sm">
              {subtitle}
            </p>
          </div>
          {action}
        </div>
      </div>
    </div>
  );
}

/** @deprecated Use ThemedEventReserveBar */
export const ThemedEventMobileReserveBar = ThemedEventReserveBar;
