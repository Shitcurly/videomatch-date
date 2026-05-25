"use client";

import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";

export function BookingsPageLoading() {
  return (
    <AppShell>
      <div className="h-9 w-44 animate-pulse rounded-lg bg-accent-soft/50" aria-hidden />
      <div className="mt-2 h-4 w-56 animate-pulse rounded bg-accent-soft/35" aria-hidden />

      <div
        className="mt-10 flex flex-col items-center gap-3 py-6"
        role="status"
        aria-live="polite"
        aria-label="Loading bookings"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-soft border-t-accent" />
        <p className="text-sm text-ink-muted">Loading your bookings…</p>
      </div>

      <div className="space-y-4" aria-hidden>
        {[0, 1].map((i) => (
          <GlassPanel key={i} className="p-6">
            <div className="h-5 w-40 animate-pulse rounded bg-accent-soft/45" />
            <div className="mt-3 h-4 w-52 animate-pulse rounded bg-accent-soft/30" />
            <div className="mt-2 h-4 w-24 animate-pulse rounded bg-accent-soft/30" />
          </GlassPanel>
        ))}
      </div>
    </AppShell>
  );
}
