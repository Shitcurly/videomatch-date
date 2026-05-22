"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Booking } from "@/lib/api";

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    api
      .confirmBooking(sessionId)
      .then((r) => setBooking(r.data))
      .catch((e: ApiError) => setError(e.message));
  }, [sessionId]);

  return (
    <AppShell>
      <GlassPanel className="p-10 text-center max-w-lg mx-auto">
        <CheckCircle2 className="mx-auto text-sage" size={48} />
        <h1 className="font-display mt-6 text-2xl text-ink">You are reserved</h1>
        {booking && (
          <p className="mt-4 text-ink-muted">
            {booking.salon?.title}
            <br />
            {booking.occurrence?.starts_at_label}
          </p>
        )}
        {error && (
          <p className="mt-4 text-sm text-danger">
            {error} — check My bookings for status.
          </p>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/bookings">
            <Button>My bookings</Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="secondary">Dashboard</Button>
          </Link>
        </div>
      </GlassPanel>
    </AppShell>
  );
}

export default function BookingSuccessPage() {
  return (
    <Suspense fallback={<AppShell><p className="text-ink-muted">Confirming…</p></AppShell>}>
      <SuccessContent />
    </Suspense>
  );
}
