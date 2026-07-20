import { countdownParts, type CountdownParts } from "@/lib/bookings";

export function msUntilStart(
  startsAt: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (!startsAt) return null;
  const startMs = Date.parse(startsAt);
  return Number.isFinite(startMs) ? startMs - now : null;
}

export function msUntilEnd(
  endsAt: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (!endsAt) return null;
  const endMs = Date.parse(endsAt);
  return Number.isFinite(endMs) ? endMs - now : null;
}

/** Compact label for timers, e.g. "2h 15m" or "45s". */
export function formatCountdownCompact(parts: CountdownParts): string {
  if (parts.days > 0) {
    return `${parts.days}d ${parts.hours}h ${parts.minutes}m`;
  }
  if (parts.hours > 0) {
    return `${parts.hours}h ${parts.minutes}m ${parts.seconds}s`;
  }
  if (parts.minutes > 0) {
    return `${parts.minutes}m ${parts.seconds}s`;
  }
  return `${parts.seconds}s`;
}

export type EventRemainingState =
  | { kind: "ended" }
  | { kind: "starts_in"; ms: number; parts: CountdownParts }
  | { kind: "remaining"; ms: number; parts: CountdownParts };

export function eventRemainingState(
  startsAt: string,
  endsAt: string,
  status: "lobby" | "live" | "ended",
  now: number = Date.now(),
): EventRemainingState | null {
  if (status === "ended") {
    return { kind: "ended" };
  }

  if (status === "live") {
    const ms = msUntilEnd(endsAt, now);
    if (ms === null) return null;
    return { kind: "remaining", ms, parts: countdownParts(ms) };
  }

  const ms = msUntilStart(startsAt, now);
  if (ms === null) return null;
  return { kind: "starts_in", ms, parts: countdownParts(ms) };
}
