"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api, ApiError, type Booking } from "@/lib/api";
import { isBookingEnded } from "@/lib/bookings";
import { cn } from "@/lib/utils";
import { CardPaymentModal } from "@/components/themed-events/card-payment-modal";

/**
 * Pull a compact date tile (month + day) and a short meta line out of the
 * server-formatted label (e.g. "Monday, Jul 13 · 6:00 PM"), so the tile always
 * matches the displayed time rather than re-deriving it client-side.
 */
function parseLabel(label?: string | null) {
  if (!label) return null;
  const [datePart, time] = label.split("·").map((s) => s.trim());
  const [weekday, monthDay] = datePart.includes(",")
    ? [datePart.slice(0, datePart.indexOf(",")).trim(), datePart.slice(datePart.indexOf(",") + 1).trim()]
    : [null, datePart];
  const md = monthDay?.match(/([A-Za-z]+)\s+(\d{1,2})/);
  return {
    weekday,
    month: md?.[1] ?? null,
    day: md?.[2] ?? null,
    time: time ?? null,
  };
}

export function BookingCard({ booking }: { booking: Booking }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<{
    clientSecret: string;
    publishableKey: string;
  } | null>(null);
  const ended = isBookingEnded(booking);
  const canEnter = booking.status === "paid" && booking.occurrence;
  const isPending = booking.status === "pending";
  const parsed = parseLabel(booking.occurrence?.starts_at_label);

  async function completePayment() {
    if (!booking.occurrence?.id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.checkout(booking.occurrence.id);
      if (res.client_secret && res.publishable_key) {
        setPayment({ clientSecret: res.client_secret, publishableKey: res.publishable_key });
      } else {
        window.location.reload();
      }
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

  // Short meta line: weekday · time, falling back to the full label.
  const when =
    parsed?.weekday && parsed.time
      ? `${parsed.weekday} · ${parsed.time}`
      : booking.occurrence?.starts_at_label ?? "—";

  return (
    <GlassPanel className={cn("p-3 sm:p-4", ended && "opacity-90")}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          {/* Date tile — scannable anchor */}
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl leading-none",
              ended ? "bg-accent-soft/40 text-ink-muted" : "bg-accent-soft/70 text-ink",
            )}
            aria-hidden
          >
            {parsed?.month && parsed.day ? (
              <>
                <span className="text-[10px] font-semibold uppercase tracking-wide">
                  {parsed.month}
                </span>
                <span className="font-display text-lg">{parsed.day}</span>
              </>
            ) : (
              <Calendar size={20} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="truncate font-display text-base text-ink sm:text-lg">
                {booking.themed_event?.title ?? "Themed Event"}
              </p>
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
            <p className="mt-1 truncate text-sm text-ink-muted">
              {when}
              <span aria-hidden> · </span>
              <span
                className={
                  booking.status === "paid" ? "font-medium text-sage" : "capitalize"
                }
              >
                {booking.status}
              </span>
              {" · "}
              {booking.amount_formatted}
              {booking.card_display && (
                <>
                  <span aria-hidden> · </span>
                  {booking.card_display}
                </>
              )}
            </p>
            {error && <p className="mt-1 text-sm text-danger">{error}</p>}
          </div>
        </div>

        <div className="flex w-full min-w-0 shrink-0 flex-col gap-2 max-sm:pl-[3.75rem] sm:w-auto sm:flex-row sm:items-center">
          {isPending && (
            <>
              <Button
                size="sm"
                className="w-full whitespace-nowrap sm:w-auto"
                disabled={busy}
                onClick={() => void completePayment()}
              >
                {busy ? "Starting…" : "Complete payment"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="w-full whitespace-nowrap sm:w-auto"
                disabled={busy}
                onClick={() => void cancelPending()}
              >
                Cancel
              </Button>
            </>
          )}
          {canEnter && (
            <>
              <Link
                href={`/themed-event-room/${booking.occurrence!.id}`}
                className="min-w-0 sm:flex-none"
              >
                <Button
                  size="sm"
                  variant={ended ? "secondary" : "primary"}
                  className="w-full whitespace-nowrap sm:w-auto"
                >
                  <span className="sm:hidden">{ended ? "View room" : "Enter room"}</span>
                  <span className="hidden sm:inline">
                    {ended ? "View themed event room" : "Enter themed event room"}
                  </span>
                </Button>
              </Link>
              {booking.themed_event && (
                <Link
                  href={`/themed-events/${booking.themed_event.slug}`}
                  className="min-w-0 sm:flex-none"
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full whitespace-nowrap sm:w-auto"
                  >
                    Details
                  </Button>
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      <CardPaymentModal
        open={payment !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPayment(null);
        }}
        clientSecret={payment?.clientSecret ?? null}
        publishableKey={payment?.publishableKey ?? null}
        amountLabel={booking.amount_formatted}
        onSuccess={() => {
          setPayment(null);
          window.location.reload();
        }}
      />
    </GlassPanel>
  );
}
