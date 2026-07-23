import { Skeleton } from "@/components/ui/skeleton";

export default function MatchesLoading() {
  return (
    <div
      className="mx-auto w-full max-w-3xl space-y-6"
      role="status"
      aria-label="Loading matches"
    >
      <div className="space-y-2">
        <Skeleton className="h-7 w-40 max-w-[50%]" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex min-w-0 gap-4 rounded-2xl border border-accent-soft/60 p-5"
          >
            <Skeleton className="h-14 w-14 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-5 w-28 max-w-[60%]" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
