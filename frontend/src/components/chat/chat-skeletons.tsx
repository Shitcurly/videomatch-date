import { cn } from "@/lib/utils";

function Shimmer({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-accent-soft/50", className)}
      aria-hidden
    />
  );
}

export function InboxRowSkeleton() {
  return (
    <div className="mb-1 flex items-start gap-3 rounded-2xl px-3 py-3">
      <Shimmer className="h-12 w-12 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex justify-between gap-2">
          <Shimmer className="h-4 w-24" />
          <Shimmer className="h-3 w-10" />
        </div>
        <Shimmer className="h-3 w-full max-w-[200px]" />
        <Shimmer className="h-3 w-16" />
      </div>
    </div>
  );
}

export function InboxSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="px-2 py-2" aria-label="Loading conversations" role="status">
      {Array.from({ length: rows }).map((_, i) => (
        <InboxRowSkeleton key={i} />
      ))}
    </div>
  );
}

export function MessageBubbleSkeleton({ align }: { align: "start" | "end" }) {
  return (
    <div
      className={cn(
        "flex items-end gap-2",
        align === "end" ? "flex-row-reverse" : "flex-row",
      )}
      aria-hidden
    >
      <Shimmer className="h-8 w-8 shrink-0 rounded-full" />
      <Shimmer
        className={cn(
          "h-10 rounded-2xl",
          align === "end" ? "w-48" : "w-56",
        )}
      />
    </div>
  );
}

export function ThreadSkeleton() {
  return (
    <div className="space-y-4 p-4" aria-label="Loading messages" role="status">
      <div className="flex justify-center">
        <Shimmer className="h-3 w-20" />
      </div>
      <MessageBubbleSkeleton align="start" />
      <MessageBubbleSkeleton align="end" />
      <MessageBubbleSkeleton align="start" />
      <MessageBubbleSkeleton align="end" />
      <MessageBubbleSkeleton align="start" />
    </div>
  );
}

export function ThreadHeaderSkeleton() {
  return (
    <div className="mb-4 flex items-center gap-3 border-b border-accent-soft/60 pb-4">
      <Shimmer className="h-10 w-10 rounded-full" />
      <div className="space-y-2">
        <Shimmer className="h-5 w-32" />
        <Shimmer className="h-3 w-20" />
      </div>
    </div>
  );
}
