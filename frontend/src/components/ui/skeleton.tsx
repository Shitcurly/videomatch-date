import { cn } from "@/lib/utils";

/** Shared loading placeholder, matching the chat skeleton treatment. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-accent-soft/50", className)}
      aria-hidden
    />
  );
}
