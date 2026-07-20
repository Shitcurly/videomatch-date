"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

function CancelContent() {
  const bookingId = useSearchParams().get("booking_id");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!bookingId) return;
    const id = Number(bookingId);
    if (!Number.isFinite(id)) return;

    api
      .cancelBooking(id)
      .then((r) => setMessage(r.message))
      .catch(() => {
        setMessage("Checkout cancelled. Any pending booking will expire automatically.");
      });
  }, [bookingId]);

  return (
    <AppShell>
      <GlassPanel className="p-10 text-center max-w-lg mx-auto">
        <h1 className="font-display text-2xl text-ink">Checkout cancelled</h1>
        <p className="mt-4 text-ink-muted">
          Your card was not charged. You can try again when ready.
        </p>
        {message && <p className="mt-3 text-sm text-ink-muted">{message}</p>}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/themed-events">
            <Button>Back to themed events</Button>
          </Link>
          <Link href="/bookings">
            <Button variant="secondary">My bookings</Button>
          </Link>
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
