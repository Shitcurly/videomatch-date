import { Skeleton } from "@/components/ui/skeleton";
import { GlassPanel } from "@/components/ui/glass-panel";

/** Loading UI for /bookings — rendered inside AppShell via route loading.tsx. */
export function BookingsPageLoading() {
  return (
    <div className="w-full min-w-0" role="status" aria-label="Loading bookings">
      <Skeleton className="h-9 w-44 max-w-[50%]" />
      <Skeleton className="mt-2 h-4 w-56 max-w-full" />

      <Skeleton className="mt-6 h-28 w-full rounded-2xl" />

      <div className="mt-10 space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <GlassPanel key={i} className="min-w-0 overflow-hidden p-0">
              <Skeleton className="aspect-[16/9] w-full rounded-none rounded-t-2xl" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-5 w-40 max-w-[80%]" />
                <Skeleton className="h-4 w-32 max-w-full" />
                <Skeleton className="h-4 w-28 max-w-[60%]" />
                <Skeleton className="mt-2 h-9 w-full rounded-lg" />
              </div>
            </GlassPanel>
          ))}
        </div>
      </div>
    </div>
  );
}
