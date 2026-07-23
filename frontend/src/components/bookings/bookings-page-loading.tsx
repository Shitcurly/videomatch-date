import { Skeleton } from "@/components/ui/skeleton";
import { GlassPanel } from "@/components/ui/glass-panel";

/** Loading UI for /bookings — rendered inside AppShell via route loading.tsx. */
export function BookingsPageLoading() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl" role="status" aria-label="Loading bookings">
      <Skeleton className="h-9 w-44 max-w-[50%]" />
      <Skeleton className="mt-2 h-4 w-56 max-w-full" />

      <div className="mt-10 space-y-4">
        {[0, 1, 2].map((i) => (
          <GlassPanel key={i} className="min-w-0 p-5 sm:p-6">
            <div className="flex min-w-0 gap-4">
              <Skeleton className="h-16 w-16 shrink-0 rounded-xl sm:h-20 sm:w-20" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-5 w-40 max-w-[70%]" />
                <Skeleton className="h-4 w-52 max-w-full" />
                <Skeleton className="h-4 w-24 max-w-[40%]" />
              </div>
            </div>
          </GlassPanel>
        ))}
      </div>
    </div>
  );
}
