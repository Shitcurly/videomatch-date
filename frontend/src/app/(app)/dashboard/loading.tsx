import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div
      className="mx-auto w-full min-w-0 max-w-5xl space-y-8"
      role="status"
      aria-label="Loading dashboard"
    >
      <div className="space-y-3">
        <Skeleton className="h-7 w-56 max-w-[70%]" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="min-w-0 space-y-3 rounded-2xl border border-accent-soft/60 p-5"
          >
            <Skeleton className="h-4 w-24 max-w-[50%]" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>

      <div className="min-w-0 space-y-3 rounded-2xl border border-accent-soft/60 p-5">
        <Skeleton className="h-5 w-40 max-w-[40%]" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6 max-w-full" />
      </div>
    </div>
  );
}
