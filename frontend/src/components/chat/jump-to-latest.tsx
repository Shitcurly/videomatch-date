"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type JumpToLatestProps = {
  visible: boolean;
  unreadBelow?: number;
  onClick: () => void;
  className?: string;
};

export function JumpToLatest({
  visible,
  unreadBelow = 0,
  onClick,
  className,
}: JumpToLatestProps) {
  if (!visible) return null;

  const label =
    unreadBelow > 0
      ? `${unreadBelow > 99 ? "99+" : unreadBelow} new · Jump to latest`
      : "Jump to latest";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-accent-soft bg-surface px-3 py-2 text-xs font-medium text-ink shadow-[var(--shadow-soft)] transition-[opacity,transform] duration-200 ease-out",
        "hover:border-accent hover:bg-accent-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        "motion-reduce:transition-none",
        className,
      )}
      aria-label={label}
    >
      <ChevronDown size={14} aria-hidden />
      {label}
    </button>
  );
}
