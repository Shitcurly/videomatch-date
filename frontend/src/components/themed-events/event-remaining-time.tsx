"use client";

import { useEffect, useState } from "react";
import { Clock, Radio } from "lucide-react";
import { type CountdownParts } from "@/lib/bookings";
import {
  eventRemainingState,
  formatCountdownCompact,
} from "@/lib/event-time";
import { cn } from "@/lib/utils";

const UNITS: { key: keyof CountdownParts; label: string }[] = [
  { key: "days", label: "days" },
  { key: "hours", label: "hrs" },
  { key: "minutes", label: "min" },
  { key: "seconds", label: "sec" },
];

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

function visibleUnits(parts: CountdownParts): typeof UNITS {
  const firstNonZero = UNITS.findIndex((u) => parts[u.key] > 0);
  if (firstNonZero === -1) return UNITS.slice(-2);
  return UNITS.slice(Math.min(firstNonZero, UNITS.length - 2));
}

type EventRemainingTimeProps = {
  startsAt: string;
  endsAt: string;
  status: "lobby" | "live" | "ended";
  className?: string;
  variant?: "inline" | "prominent";
};

/**
 * Live-updating remaining time for a themed event occurrence.
 * Lobby → time until start; live → time until end; ended → static label.
 */
export function EventRemainingTime({
  startsAt,
  endsAt,
  status,
  className,
  variant = "inline",
}: EventRemainingTimeProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (now === null) return null;

  const state = eventRemainingState(startsAt, endsAt, status, now);
  if (!state) return null;

  if (state.kind === "ended") {
    if (variant === "prominent") {
      return (
        <div
          className={cn(
            "w-full rounded-2xl border border-accent-soft/50 bg-surface/40 px-4 py-3 text-center",
            className,
          )}
        >
          <p className="text-sm font-medium text-ink-muted">Event ended</p>
        </div>
      );
    }
    return (
      <p className={cn("text-sm text-ink-muted", className)}>Event ended</p>
    );
  }

  const isLive = state.kind === "remaining";
  const heading = isLive ? "Time remaining" : "Starts in";
  const compactLabel = isLive
    ? `${formatCountdownCompact(state.parts)} remaining`
    : `Starts in ${formatCountdownCompact(state.parts)}`;

  if (variant === "prominent") {
    const units = visibleUnits(state.parts);

    return (
      <div
        className={cn(
          "w-full min-w-[14rem] overflow-hidden rounded-2xl border shadow-sm",
          isLive
            ? "border-sage/35 bg-gradient-to-br from-sage/15 via-surface/50 to-surface/30"
            : "border-accent/35 bg-gradient-to-br from-accent/15 via-surface/50 to-surface/30",
          className,
        )}
        role="timer"
        aria-live="off"
      >
        <div
          className={cn(
            "flex items-center justify-center gap-1.5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]",
            isLive ? "text-sage" : "text-accent",
          )}
        >
          {isLive ? (
            <Radio size={12} className="motion-reduce:animate-none animate-pulse" />
          ) : (
            <Clock size={12} />
          )}
          {heading}
        </div>

        <div className="flex items-stretch justify-center gap-1.5 px-3 pb-3">
          {units.map((unit, i) => (
            <div key={unit.key} className="flex items-center gap-1.5">
              {i > 0 && (
                <span
                  className="pb-4 font-display text-lg leading-none text-ink-muted/50"
                  aria-hidden
                >
                  :
                </span>
              )}
              <div className="flex min-w-[3rem] flex-col items-center rounded-xl border border-white/10 bg-black/25 px-2 py-2 backdrop-blur-sm">
                <span className="font-display text-2xl leading-none text-ink tabular-nums">
                  {pad(state.parts[unit.key])}
                </span>
                <span className="mt-1 text-[10px] uppercase tracking-wide text-ink-muted">
                  {unit.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <p
      className={cn(
        "flex items-center gap-1.5 text-sm font-medium",
        isLive ? "text-sage" : "text-accent",
        className,
      )}
      role="timer"
      aria-live="off"
    >
      {isLive ? (
        <Radio size={14} className="motion-reduce:animate-none animate-pulse" />
      ) : (
        <Clock size={14} />
      )}
      {compactLabel}
    </p>
  );
}
