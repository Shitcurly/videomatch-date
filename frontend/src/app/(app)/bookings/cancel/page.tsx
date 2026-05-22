"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";

function CancelContent() {
  const bookingId = useSearchParams().get("booking_id");

  return (
    <AppShell>
      <GlassPanel className="p-10 text-center max-w-lg mx-auto">
        <h1 className="font-display text-2xl text-ink">Checkout cancelled</h1>
        <p className="mt-4 text-ink-muted">
          Your cart was not charged. You can try again when ready.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/salons">
            <Button>Back to salons</Button>
          </Link>
          {bookingId && (
            <Link href="/bookings">
              <Button variant="secondary">My bookings</Button>
            </Link>
          )}
        </div>
      </GlassPanel>
    </AppShell>
  );
}

export default function BookingCancelPage() {
  return (
    <Suspense fallback={<AppShell><p className="text-ink-muted">Loading…</p></AppShell>}>
      <CancelContent />
    </Suspense>
  );
}
