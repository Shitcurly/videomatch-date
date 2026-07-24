"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, Radio } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { type Booking } from "@/lib/api";
import {
  countdownParts,
  isBookingLive,
  msUntilStart,
  type CountdownParts,
} from "@/lib/bookings";

const UNITS: { key: keyof CountdownParts; label: string }[] = [
  { key: "days", label: "days" },
  { key: "hours", label: "hrs" },
  { key: "minutes", label: "min" },
  { key: "seconds", label: "sec" },
];

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

/**
 * Live countdown to the user's earliest upcoming booked themed event. Re-computes every
 * second on the client; renders nothing until mounted to avoid a hydration
 * mismatch with the server-rendered timestamp.
 */
export function NextThemedEventCountdown({ booking }: { booking: Booking }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (now === null) return null;

  const remaining = msUntilStart(booking, now);
  if (remaining === null) return null;

  const live = isBookingLive(booking);
  const parts = countdownParts(remaining);
  const themedEventTitle = booking.themed_event?.title ?? "Your themed event";
  const canEnter = booking.status === "paid" && booking.occurrence;

  // Drop leading zero units so short countdowns stay compact (e.g. min + sec).
  const firstNonZero = UNITS.findIndex((u) => parts[u.key] > 0);
  const visibleUnits = live
    ? []
    : firstNonZero === -1
      ? UNITS.slice(-2)
      : UNITS.slice(Math.min(firstNonZero, UNITS.length - 2));

  return (
    <GlassPanel className="p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-accent">
            {live ? (
              <>
                <Radio size={14} className="motion-reduce:animate-none animate-pulse" />
                Happening now
              </>
            ) : (
              <>
                <CalendarClock size={14} />
                Next themed event starts in
              </>
            )}
          </p>
          <p className="mt-1.5 line-clamp-2 font-display text-lg text-ink sm:text-xl">
            {themedEventTitle}
          </p>
          {booking.occurrence?.starts_at_label && (
            <p className="mt-0.5 truncate text-sm text-ink-muted">
              {booking.occurrence.starts_at_label}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {live ? (
            <p className="font-display text-2xl text-sage">Live</p>
          ) : (
            <div className="flex items-center gap-2" role="timer" aria-live="off">
              {visibleUnits.map((unit) => (
                <div
                  key={unit.key}
                  className="flex min-w-[3rem] flex-col items-center rounded-xl border border-accent-soft/70 bg-surface/60 px-2.5 py-2"
                >
                  <span className="font-display text-2xl leading-none text-ink tabular-nums">
                    {pad(parts[unit.key])}
                  </span>
                  <span className="mt-1 text-[10px] uppercase tracking-wide text-ink-muted">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          {live && canEnter && (
            <Link href={`/themed-event-room/${booking.occurrence!.id}`}>
              <Button size="sm">Enter room</Button>
            </Link>
          )}
        </div>
      </div>
    </GlassPanel>
  );
}
