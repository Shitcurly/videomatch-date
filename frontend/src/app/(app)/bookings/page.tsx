"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Calendar, Ticket } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { BookingsPageLoading } from "@/components/bookings/bookings-page-loading";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Booking } from "@/lib/api";

function BookingsContent() {
  const searchParams = useSearchParams();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const confirmed = searchParams.get("confirmed") === "1";

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getBookings()
      .then((r) => setBookings(r.data))
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <BookingsPageLoading />;
  }

  return (
    <AppShell>
      <h1 className="font-display text-3xl text-ink">My bookings</h1>
      <p className="mt-2 text-ink-muted">Your reserved salon experiences</p>

      {confirmed && (
        <p className="mt-6 rounded-lg bg-muted-fill px-4 py-3 text-sm text-ink">
          Booking confirmed. See you at the salon.
        </p>
      )}
      {error && (
        <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      <div className="mt-10 space-y-4">
        {bookings.length === 0 && !error && (
          <GlassPanel className="p-10 text-center">
            <Ticket className="mx-auto text-accent" size={40} />
            <p className="mt-4 text-ink-muted">No bookings yet</p>
            <Link href="/salons" className="mt-6 inline-block">
              <Button>Browse salons</Button>
            </Link>
          </GlassPanel>
        )}

        {bookings.map((b) => (
          <GlassPanel key={b.id} className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-lg text-ink">
                  {b.salon?.title ?? "Salon"}
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
                  <Calendar size={14} />
                  {b.occurrence?.starts_at_label ?? "—"}
                </p>
                <p className="mt-2 text-sm">
                  <span
                    className={
                      b.status === "paid"
                        ? "text-sage font-medium"
                        : "text-ink-muted capitalize"
                    }
                  >
                    {b.status}
                  </span>
                  {" · "}
                  {b.amount_formatted}
                </p>
              </div>
              {b.status === "paid" && b.occurrence && (
                <div className="flex flex-wrap gap-2">
                  <Link href={`/salon-room/${b.occurrence.id}`}>
                    <Button size="sm">Enter salon room</Button>
                  </Link>
                  {b.salon && (
                    <Link href={`/salons/${b.salon.slug}`}>
                      <Button variant="secondary" size="sm">
                        Details
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </GlassPanel>
        ))}
      </div>
    </AppShell>
  );
}

export default function BookingsPage() {
  return (
    <Suspense fallback={<BookingsPageLoading />}>
      <BookingsContent />
    </Suspense>
  );
}
