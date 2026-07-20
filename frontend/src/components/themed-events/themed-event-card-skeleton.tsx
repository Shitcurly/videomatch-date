import { GlassPanel } from "@/components/ui/glass-panel";
import { Skeleton } from "@/components/ui/skeleton";

export function ThemedEventCardSkeleton() {
  return (
    <GlassPanel className="flex h-full flex-col overflow-hidden p-0" aria-hidden>
      <Skeleton className="aspect-[4/3] w-full shrink-0 rounded-none rounded-t-2xl" />
      <div className="flex min-h-[15.5rem] flex-1 flex-col space-y-0 p-6">
        <Skeleton className="h-[3.25rem] w-full" />
        <Skeleton className="mt-2 h-[2.75rem] w-full" />
        <Skeleton className="mt-3 h-[3rem] w-2/3" />
        <Skeleton className="mt-auto h-9 w-full rounded-full" />
      </div>
    </GlassPanel>
  );
}
