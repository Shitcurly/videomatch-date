import type { Booking } from "@/lib/api";

export function bookingDateKey(b: Booking): number {
  const raw = b.occurrence?.starts_at ?? b.paid_at ?? null;
  if (!raw) return Number.POSITIVE_INFINITY;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : Number.POSITIVE_INFINITY;
}

export function bookingEndKey(b: Booking): number {
  const raw = b.occurrence?.ends_at ?? b.occurrence?.starts_at ?? b.paid_at ?? null;
  if (!raw) return 0;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : 0;
}

/** Salon has finished (after occurrence end time). */
export function isBookingEnded(b: Booking): boolean {
  const end = b.occurrence?.ends_at ?? b.occurrence?.starts_at;
  if (!end) return false;
  const t = Date.parse(end);
  return Number.isFinite(t) && t < Date.now();
}

export function partitionBookings(bookings: Booking[]): {
  upcoming: Booking[];
  ended: Booking[];
} {
  const upcoming: Booking[] = [];
  const ended: Booking[] = [];

  for (const b of bookings) {
    if (isBookingEnded(b)) ended.push(b);
    else upcoming.push(b);
  }

  upcoming.sort((a, b) => bookingDateKey(a) - bookingDateKey(b));
  ended.sort((a, b) => bookingEndKey(b) - bookingEndKey(a));

  return { upcoming, ended };
}
