"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, Clock, Ticket } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MediaImage } from "@/components/marketing/media-image";
import { api, ApiError, type Booking } from "@/lib/api";
import { isBookingEnded } from "@/lib/bookings";
import { themedEventImageUrl } from "@/lib/themed-event-images";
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
  const slug = booking.themed_event?.slug ?? "";
  const title = booking.themed_event?.title ?? "Themed Event";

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

  const when =
    parsed?.weekday && parsed.time
      ? `${parsed.weekday} · ${parsed.time}`
      : booking.occurrence?.starts_at_label ?? "—";

  return (
    <GlassPanel
      className={cn(
        "flex h-full flex-col overflow-hidden p-0 transition-shadow duration-300",
        "hover:shadow-[var(--shadow-lift)]",
        ended && "opacity-90",
      )}
    >
      <div className="relative">
        <MediaImage
          src={themedEventImageUrl(slug, booking.themed_event?.image_url)}
          alt=""
          aspect="aspect-[16/9]"
          className="shrink-0 rounded-none rounded-t-2xl"
        />
        <div
          className={cn(
            "absolute left-3 top-3 flex flex-col items-center justify-center rounded-xl px-2.5 py-1.5 leading-none shadow-sm",
            ended
              ? "bg-surface/90 text-ink-muted backdrop-blur-sm"
              : "bg-surface/95 text-ink backdrop-blur-sm",
          )}
          aria-hidden
        >
          {parsed?.month && parsed.day ? (
            <>
              <span className="text-[10px] font-semibold uppercase tracking-wide">
                {parsed.month}
              </span>
              <span className="font-display text-lg tabular-nums">{parsed.day}</span>
            </>
          ) : (
            <Calendar size={18} />
          )}
        </div>
        <div className="absolute right-3 top-3">
          {isPending ? (
            <Badge className="bg-amber-500/90 text-amber-950 shadow-sm">Payment pending</Badge>
          ) : ended ? (
            <Badge className="bg-surface/90 text-ink-muted shadow-sm backdrop-blur-sm">
              Ended
            </Badge>
          ) : (
            <Badge className="bg-sage/90 text-ink shadow-sm">Upcoming</Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0 space-y-1.5">
          <h3 className="line-clamp-2 font-display text-base leading-snug text-ink sm:text-lg">
            {title}
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-ink-muted">
            <Clock size={14} className="shrink-0 text-accent" aria-hidden />
            <span className="truncate">{when}</span>
          </p>
          <p className="flex items-center gap-1.5 text-sm text-ink-muted">
            <Ticket size={14} className="shrink-0 text-accent" aria-hidden />
            <span className="truncate">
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
                  {" · "}
                  {booking.card_display}
                </>
              )}
            </span>
          </p>
          {error && <p className="text-sm text-danger">{error}</p>}
        </div>

        <div className="mt-auto flex flex-col gap-2 pt-1">
          {isPending && (
            <>
              <Button
                size="sm"
                className="w-full"
                disabled={busy}
                onClick={() => void completePayment()}
              >
                {busy ? "Starting…" : "Complete payment"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                disabled={busy}
                onClick={() => void cancelPending()}
              >
                Cancel
              </Button>
            </>
          )}
          {canEnter && (
            <>
              <Link href={`/themed-event-room/${booking.occurrence!.id}`} className="block">
                <Button
                  size="sm"
                  variant={ended ? "secondary" : "primary"}
                  className="w-full"
                >
                  {ended ? "View room" : "Enter room"}
                </Button>
              </Link>
              {booking.themed_event && (
                <Link href={`/themed-events/${booking.themed_event.slug}`} className="block">
                  <Button variant="secondary" size="sm" className="w-full">
                    Event details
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
