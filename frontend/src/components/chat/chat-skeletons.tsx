import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export function InboxRowSkeleton() {
  return (
    <div className="mb-1 flex min-w-0 items-start gap-3 rounded-2xl px-3 py-3">
      <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex justify-between gap-2">
          <Skeleton className="h-4 w-24 max-w-[40%]" />
          <Skeleton className="h-3 w-10 shrink-0" />
        </div>
        <Skeleton className="h-3 w-full max-w-[12.5rem]" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

export function InboxSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="min-w-0 px-2 py-2" aria-label="Loading conversations" role="status">
      {Array.from({ length: rows }).map((_, i) => (
        <InboxRowSkeleton key={i} />
      ))}
    </div>
  );
}

export function MessageBubbleSkeleton({
  align,
  widthClass,
}: {
  align: "start" | "end";
  /** Flexible width — prefer max-w % so the pane can shrink. */
  widthClass?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-end gap-2",
        align === "end" ? "flex-row-reverse" : "flex-row",
      )}
      aria-hidden
    >
      <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
      <Skeleton
        className={cn(
          "h-10 max-w-[min(70%,18rem)] rounded-2xl",
          widthClass ?? (align === "end" ? "w-[55%]" : "w-[65%]"),
        )}
      />
    </div>
  );
}

/** Bubbles-only placeholder (used inside an already-mounted thread panel). */
export function ThreadSkeleton() {
  return (
    <div
      className="min-h-0 min-w-0 flex-1 space-y-3 overflow-hidden p-4"
      aria-label="Loading messages"
      role="status"
    >
      <div className="flex justify-center py-1">
        <Skeleton className="h-3 w-20" />
      </div>
      <MessageBubbleSkeleton align="start" />
      <MessageBubbleSkeleton align="end" />
      <MessageBubbleSkeleton align="start" widthClass="w-[45%]" />
      <MessageBubbleSkeleton align="end" widthClass="w-[60%]" />
      <MessageBubbleSkeleton align="start" widthClass="w-[50%]" />
    </div>
  );
}

export function ThreadHeaderSkeleton() {
  return (
    <div className="mb-0 flex min-w-0 shrink-0 items-center gap-3 border-b border-accent-soft/60 pb-4">
      <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-5 w-32 max-w-[50%]" />
        <Skeleton className="h-3 w-20 max-w-[35%]" />
      </div>
    </div>
  );
}

/**
 * Full thread-column placeholder for route transitions.
 * Mirrors MessagesThread chrome so the loader stays inside the pane
 * (no overflow into the inbox, no collapsed black void at the bottom).
 */
export function ThreadPaneSkeleton() {
  return (
    <div
      className="flex h-full min-h-[min(70dvh,32rem)] min-w-0 flex-1 flex-col overflow-hidden"
      aria-label="Loading conversation"
      role="status"
    >
      <ThreadHeaderSkeleton />

      <div className="glass-panel relative mt-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl sm:mt-3">
        <ThreadSkeleton />

        <div className="shrink-0 border-t border-accent-soft/60 p-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
            <Skeleton className="h-10 min-w-0 flex-1 rounded-full" />
            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
