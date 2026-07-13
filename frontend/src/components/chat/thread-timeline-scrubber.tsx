"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

export type TimelineDay = {
  id: string;
  label: string;
  shortLabel: string;
};

type ThreadTimelineScrubberProps = {
  days: TimelineDay[];
  activeId?: string | null;
  onJump: (dayId: string) => void;
  visible: boolean;
  className?: string;
};

/**
 * Subtle right-edge scrubber for long threads — jump by day without hunting.
 * Affordance: visible only when the user has scrolled up and there are 2+ days.
 */
export function ThreadTimelineScrubber({
  days,
  activeId,
  onJump,
  visible,
  className,
}: ThreadTimelineScrubberProps) {
  const items = useMemo(() => days.slice(-12), [days]);

  if (!visible || items.length < 2) return null;

  return (
    <nav
      aria-label="Jump by day"
      className={cn(
        "pointer-events-none absolute top-1/2 right-1 z-10 hidden max-h-[50%] -translate-y-1/2 flex-col items-end gap-1 overflow-y-auto pr-0.5 sm:flex",
        "opacity-0 transition-opacity duration-200 ease-out group-hover/thread:pointer-events-auto group-hover/thread:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100",
        "motion-reduce:transition-none",
        className,
      )}
    >
      {items.map((day) => (
        <button
          key={day.id}
          type="button"
          title={day.label}
          onClick={() => onJump(day.id)}
          className={cn(
            "pointer-events-auto max-w-[4.5rem] truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium tabular-nums transition-colors duration-150 ease-out",
            "bg-surface/90 text-ink-muted shadow-sm ring-1 ring-accent-soft/60 backdrop-blur-sm",
            "hover:bg-accent-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            activeId === day.id && "bg-accent/30 text-ink ring-accent/40",
          )}
        >
          {day.shortLabel}
        </button>
      ))}
    </nav>
  );
}

export function timelineDaysFromGroups(
  groups: { label: string }[],
): TimelineDay[] {
  return groups.map((g, index) => {
    const short =
      g.label.split(",").pop()?.trim() ??
      g.label.slice(0, 8);
    return {
      id: `day-${index}`,
      label: g.label,
      shortLabel: short,
    };
  });
}
