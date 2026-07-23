import { Skeleton } from "@/components/ui/skeleton";

export default function DiscoverLoading() {
  return (
    <div
      className="mx-auto w-full min-w-0 max-w-xl"
      role="status"
      aria-label="Loading today's profiles"
    >
      <Skeleton className="mx-auto h-5 w-40 max-w-[60%]" />
      <Skeleton className="mx-auto mt-3 h-3 w-56 max-w-[80%]" />

      <div className="mt-8 overflow-hidden rounded-3xl border border-accent-soft/60">
        <Skeleton className="aspect-[4/5] w-full rounded-none" />
        <div className="min-w-0 space-y-3 p-5">
          <Skeleton className="h-5 w-1/2 max-w-full" />
          <Skeleton className="h-3 w-3/4 max-w-full" />
          <Skeleton className="h-3 w-2/3 max-w-full" />
          <div className="mt-4 flex min-w-0 gap-3">
            <Skeleton className="h-11 min-w-0 flex-1 rounded-full" />
            <Skeleton className="h-11 min-w-0 flex-1 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
