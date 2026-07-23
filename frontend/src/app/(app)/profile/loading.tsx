import { Skeleton } from "@/components/ui/skeleton";

export default function ProfileLoading() {
  return (
    <div
      className="mx-auto w-full min-w-0 max-w-3xl"
      role="status"
      aria-label="Loading profile"
    >
      <div className="flex min-w-0 items-center gap-4">
        <Skeleton className="h-20 w-20 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-6 w-48 max-w-full" />
          <Skeleton className="h-3 w-32 max-w-[60%]" />
        </div>
      </div>

      <Skeleton className="mt-6 h-2 w-full rounded-full" />

      <div className="mt-8 space-y-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="min-w-0 space-y-4 rounded-2xl border border-accent-soft/60 p-5"
          >
            <Skeleton className="h-5 w-40 max-w-[50%]" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
