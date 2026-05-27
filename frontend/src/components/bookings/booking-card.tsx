import Link from "next/link";
import { Calendar } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Booking } from "@/lib/api";
import { isBookingEnded } from "@/lib/bookings";

export function BookingCard({ booking }: { booking: Booking }) {
  const ended = isBookingEnded(booking);
  const canEnter = booking.status === "paid" && booking.occurrence;

  return (
    <GlassPanel className={ended ? "p-6 opacity-90" : "p-6"}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-lg text-ink">{booking.salon?.title ?? "Salon"}</p>
            {ended ? (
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
        </div>
        {canEnter && (
          <div className="flex flex-wrap gap-2">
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
          </div>
        )}
      </div>
    </GlassPanel>
  );
}
