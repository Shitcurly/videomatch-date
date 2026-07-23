import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div
      className="mx-auto w-full max-w-3xl space-y-6"
      role="status"
      aria-label="Loading settings"
    >
      <div className="space-y-2">
        <Skeleton className="h-7 w-36 max-w-[40%]" />
        <Skeleton className="h-4 w-56 max-w-full" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-accent-soft/60">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex min-w-0 items-center gap-3 border-b border-accent-soft/40 px-5 py-4 last:border-b-0"
          >
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-32 max-w-[50%]" />
              <Skeleton className="h-3 w-48 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
