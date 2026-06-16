"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api, ApiError, type Booking } from "@/lib/api";
import { isBookingEnded } from "@/lib/bookings";

export function BookingCard({ booking }: { booking: Booking }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ended = isBookingEnded(booking);
  const canEnter = booking.status === "paid" && booking.occurrence;
  const isPending = booking.status === "pending";

  async function completePayment() {
    if (!booking.occurrence?.id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.checkout(booking.occurrence.id);
      if (res.checkout_url) {
        window.location.href = res.checkout_url;
        return;
      }
      window.location.reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not start checkout");
    } finally {
      setBusy(false);
    }
  }

  async function cancelPending() {
    if (!confirm("Cancel this unpaid booking?")) return;
    setBusy(true);
    setError(null);
    try {
      await api.cancelBooking(booking.id);
      window.location.reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not cancel booking");
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassPanel className={ended ? "p-6 opacity-90" : "p-6"}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-lg text-ink">{booking.salon?.title ?? "Salon"}</p>
            {isPending ? (
              <Badge className="bg-amber-500/20 text-amber-900 dark:text-amber-100">
                Payment pending
              </Badge>
            ) : ended ? (
              <Badge className="bg-accent-soft text-ink-muted">Ended</Badge>
            ) : (
              <Badge className="bg-sage/25 text-ink">Upcoming</Badge>
            )}
          </div>
          <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
            <Calendar size={14} />
            {booking.occurrence?.starts_at_label ?? "—"}
          </p>
          <p className="mt-2 text-sm">
            <span
              className={
                booking.status === "paid"
                  ? "font-medium text-sage"
                  : "capitalize text-ink-muted"
              }
            >
              {booking.status}
            </span>
            {" · "}
            {booking.amount_formatted}
          </p>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {isPending && (
            <>
              <Button size="sm" disabled={busy} onClick={() => void completePayment()}>
                {busy ? "Starting…" : "Complete payment"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => void cancelPending()}
              >
                Cancel
              </Button>
            </>
          )}
          {canEnter && (
            <>
              <Link href={`/salon-room/${booking.occurrence!.id}`}>
                <Button size="sm" variant={ended ? "secondary" : "primary"}>
                  {ended ? "View salon room" : "Enter salon room"}
                </Button>
              </Link>
              {booking.salon && (
                <Link href={`/salons/${booking.salon.slug}`}>
                  <Button variant="secondary" size="sm">
                    Details
                  </Button>
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </GlassPanel>
  );
}
