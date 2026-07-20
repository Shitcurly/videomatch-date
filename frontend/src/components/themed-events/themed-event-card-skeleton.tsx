import { GlassPanel } from "@/components/ui/glass-panel";
import { Skeleton } from "@/components/ui/skeleton";

export function ThemedEventCardSkeleton() {
  return (
    <GlassPanel className="flex flex-col overflow-hidden p-0" aria-hidden>
      <Skeleton className="aspect-[16/9] w-full shrink-0 rounded-none rounded-t-2xl" />
      <div className="flex flex-col gap-3 p-5">
        <Skeleton className="h-7 w-4/5" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="mt-1 h-9 w-full rounded-full" />
      </div>
    </GlassPanel>
  );
}
