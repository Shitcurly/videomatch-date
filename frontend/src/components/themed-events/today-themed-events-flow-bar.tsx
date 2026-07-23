"use client";

import Link from "next/link";
import { CalendarDays, CalendarX, ChevronRight, Sparkles } from "lucide-react";
import { themedEventImageUrl } from "@/lib/themed-event-images";
import type { ThemedEvent } from "@/lib/api";
import { cn } from "@/lib/utils";

type TodayThemedEventsFlowBarProps = {
  events: ThemedEvent[];
  className?: string;
  /** Compact rail for AppShell; fuller strip for page-local placement. */
  variant?: "shell" | "page";
};

function todayLabel(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTimeRange(event: ThemedEvent): string {
  return `${event.start_time}–${event.end_time}`;
}

function minutesFromMidnight(time: string): number {
  const [h, m] = time.split(":").map((n) => Number.parseInt(n, 10));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

/** Today's events, soonest first. */
export function filterTodayThemedEvents(events: ThemedEvent[]): ThemedEvent[] {
  const today = new Date().getDay();
  return events
    .filter((event) => event.day_of_week === today)
    .sort(
      (a, b) =>
        minutesFromMidnight(a.start_time) - minutesFromMidnight(b.start_time),
    );
}

/** Next event that has not started yet; otherwise the last one today. */
export function nextTodayThemedEvent(
  events: ThemedEvent[],
  now: Date = new Date(),
): ThemedEvent | null {
  if (events.length === 0) return null;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return (
    events.find((e) => minutesFromMidnight(e.start_time) >= nowMinutes) ??
    events[events.length - 1]
  );
}

export function TodayThemedEventsFlowBar({
  events,
  className,
  variant = "page",
}: TodayThemedEventsFlowBarProps) {
  const nextId = nextTodayThemedEvent(events)?.id ?? null;
  const isShell = variant === "shell";

  return (
    <div
      className={cn(
        isShell
          ? "sticky top-0 z-20 shrink-0"
          : "sticky top-0 z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:px-0",
        className,
      )}
      role="region"
      aria-label="Today's themed events"
    >
      <div
        className={cn(
          "overflow-hidden border border-accent/30 bg-gradient-to-r from-accent/12 via-surface/95 to-surface/90 shadow-[var(--shadow-soft)] backdrop-blur-md",
          isShell ? "rounded-xl sm:rounded-2xl" : "rounded-2xl",
        )}
      >
        <div className="flex items-stretch">
          <div
            className={cn(
              "flex shrink-0 items-center border-r border-accent-soft/50",
              isShell
                ? "gap-2 px-3 py-2 sm:gap-2.5 sm:px-3.5 sm:py-2.5"
                : "gap-2.5 px-3.5 py-2.5 sm:gap-3 sm:px-4",
            )}
          >
            <span
              className={cn(
                "flex items-center justify-center rounded-xl bg-accent/15 text-accent",
                isShell ? "h-8 w-8 sm:h-9 sm:w-9" : "h-9 w-9 sm:h-10 sm:w-10",
              )}
            >
              <CalendarDays size={isShell ? 15 : 17} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                <Sparkles size={10} aria-hidden />
                Today
              </p>
              <p
                className={cn(
                  "whitespace-nowrap font-medium text-ink",
                  isShell ? "text-xs sm:text-sm" : "text-sm",
                )}
              >
                {todayLabel()}
              </p>
            </div>
          </div>

          <div className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {events.length === 0 ? (
              <div
                className={cn(
                  "flex min-w-max items-center gap-3",
                  isShell ? "px-3 py-2 sm:py-2.5" : "px-4 py-2.5",
                )}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft/60 text-ink-muted">
                  <CalendarX size={15} aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">
                    No themed events scheduled today
                  </p>
                  <p className="text-xs text-ink-muted">
                    Explore the next available rooms and reserve ahead.
                  </p>
                </div>
                <Link
                  href="/themed-events"
                  className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full border border-accent-soft/70 px-3 py-1.5 text-xs font-medium text-accent transition hover:border-accent hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  View upcoming
                  <ChevronRight size={13} aria-hidden />
                </Link>
              </div>
            ) : (
              <div
                className={cn(
                  "flex items-center",
                  isShell
                    ? "gap-1.5 px-2 py-2 sm:gap-2 sm:px-2.5"
                    : "gap-2 px-2.5 py-2.5 sm:gap-2.5 sm:px-3",
                )}
              >
                {events.map((event) => {
                const isNext = event.id === nextId;
                return (
                  <Link
                    key={event.id}
                    href={`/themed-events/${event.slug}`}
                    className={cn(
                      "group flex shrink-0 items-center rounded-xl border transition",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      isShell
                        ? "min-w-[11.5rem] max-w-[14rem] gap-2 px-2 py-1.5"
                        : "min-w-[13.5rem] max-w-[16rem] gap-2.5 px-2.5 py-2",
                      isNext
                        ? "border-accent/55 bg-accent/10 shadow-[var(--shadow-soft)]"
                        : "border-accent-soft/60 bg-surface/85 hover:border-accent/50 hover:bg-surface hover:shadow-[var(--shadow-soft)]",
                    )}
                  >
                    <span
                      className={cn(
                        "relative shrink-0 overflow-hidden rounded-lg bg-accent-soft/40",
                        isShell ? "h-9 w-9" : "h-11 w-11",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={themedEventImageUrl(event.slug, event.image_url)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="block truncate text-sm font-medium text-ink">
                          {event.title}
                        </span>
                        {isNext && (
                          <span className="shrink-0 rounded-full bg-accent/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-accent">
                            Next
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink-muted">
                        {formatTimeRange(event)} · {event.price_formatted}
                      </span>
                    </span>
                    <ChevronRight
                      size={14}
                      className="shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-accent"
                      aria-hidden
                    />
                  </Link>
                );
              })}

                <Link
                  href="/themed-events"
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-accent transition",
                    "hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  )}
                >
                  All events
                  <ChevronRight size={14} aria-hidden />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
