"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Ticket } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { BookingsPageLoading } from "@/components/bookings/bookings-page-loading";
import { BookingCard } from "@/components/bookings/booking-card";
import { NextThemedEventCountdown } from "@/components/bookings/next-themed-event-countdown";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Booking } from "@/lib/api";
import { nextUpcomingBooking, partitionBookings } from "@/lib/bookings";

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

  const { upcoming, ended } = useMemo(() => partitionBookings(bookings), [bookings]);
  const nextBooking = useMemo(() => nextUpcomingBooking(bookings), [bookings]);

  if (loading) {
    return <BookingsPageLoading />;
  }

  const hasAny = bookings.length > 0;

  return (
    <AppShell>
      <div className="w-full min-w-0">
        <h1 className="font-display text-3xl text-ink">My bookings</h1>
        <p className="mt-2 text-ink-muted">
          Upcoming themed events first — past sessions below
        </p>

        {confirmed && (
          <p className="mt-6 rounded-lg bg-muted-fill px-4 py-3 text-sm text-ink">
            Booking confirmed. See you at the themed event.
          </p>
        )}
        {error && (
          <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        {!hasAny && !error && (
          <GlassPanel className="mt-10 p-10 text-center">
            <Ticket className="mx-auto text-accent" size={40} />
            <p className="mt-4 text-ink-muted">No bookings yet</p>
            <Link href="/themed-events" className="mt-6 inline-block">
              <Button>Browse themed events</Button>
            </Link>
          </GlassPanel>
        )}

        {nextBooking && (
          <div className="mt-6">
            <NextThemedEventCountdown booking={nextBooking} />
          </div>
        )}

        {hasAny && (
          <div className="mt-10 space-y-10 pb-2 md:pb-0">
            <section>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl text-ink">Upcoming</h2>
                <span className="text-sm text-ink-muted">
                  {upcoming.length}{" "}
                  {upcoming.length === 1 ? "themed event" : "themed events"}
                </span>
              </div>
              {upcoming.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">
                  No upcoming themed events. Browse themed events to reserve your next
                  seat.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {upcoming.map((b) => (
                    <BookingCard key={b.id} booking={b} />
                  ))}
                </div>
              )}
              {upcoming.length === 0 && (
                <Link href="/themed-events" className="mt-4 inline-block">
                  <Button size="sm">Browse themed events</Button>
                </Link>
              )}
            </section>

            {ended.length > 0 && (
              <section className="border-t border-accent-soft/60 pt-10">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-xl text-ink-muted">Past themed events</h2>
                  <span className="text-sm text-ink-muted">{ended.length} ended</span>
                </div>
                <p className="mt-1 text-sm text-ink-muted">
                  Review who you met or revisit the room after the session.
                </p>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {ended.map((b) => (
                    <BookingCard key={b.id} booking={b} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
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
