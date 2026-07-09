import { cn } from "@/lib/utils";

/** Shared loading placeholder, matching the chat skeleton treatment. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("skeleton-shimmer rounded-lg", className)}
      aria-hidden
    />
  );
}
