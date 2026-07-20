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

/** Themed Event has finished (after occurrence end time). */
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

/** Themed Event has started but not yet ended. */
export function isBookingLive(b: Booking): boolean {
  const start = b.occurrence?.starts_at;
  if (!start) return false;
  const startMs = Date.parse(start);
  if (!Number.isFinite(startMs)) return false;
  return startMs <= Date.now() && !isBookingEnded(b);
}

/** Milliseconds until the themed event starts (negative once it has begun). */
export function msUntilStart(b: Booking, now: number = Date.now()): number | null {
  const start = b.occurrence?.starts_at;
  if (!start) return null;
  const startMs = Date.parse(start);
  return Number.isFinite(startMs) ? startMs - now : null;
}

/**
 * The soonest booking whose themed event has not yet ended — the one to surface a
 * countdown for. Upcoming bookings are already sorted earliest-first, but we
 * skip any without a known start time so the countdown always has a target.
 */
export function nextUpcomingBooking(bookings: Booking[]): Booking | null {
  const { upcoming } = partitionBookings(bookings);
  return upcoming.find((b) => Number.isFinite(bookingDateKey(b))) ?? null;
}

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

/** Break a positive millisecond span into day/hour/minute/second parts. */
export function countdownParts(ms: number): CountdownParts {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}
