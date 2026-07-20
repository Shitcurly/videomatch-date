"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { ThemedEventCarousel } from "@/components/themed-events/themed-event-carousel";
import { ThemedEventMobileReserveBar } from "@/components/themed-events/themed-event-mobile-reserve-bar";
import { Button } from "@/components/ui/button";
import { api, ApiError, type ThemedEvent } from "@/lib/api";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function FilterChip({
  active,
  onClick,
  children,
  size = "md",
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  size?: "sm" | "md";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full font-medium transition-all duration-300 ease-[var(--ease-premium)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        "active:scale-[0.98] motion-reduce:active:scale-100",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-1.5 text-sm",
        active
          ? "bg-accent text-[var(--accent-fg,#1a1614)] shadow-[var(--shadow-accent)]"
          : "bg-accent-soft/60 text-ink-muted hover:bg-accent-soft hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function ThemedEventsListContent() {
  const { ready, authed } = useAuthSession();
  const [themedEvents, setThemedEvents] = useState<ThemedEvent[]>([]);
  const [filterDay, setFilterDay] = useState<number | undefined>();
  const [query, setQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeThemedEvent, setActiveThemedEvent] = useState<ThemedEvent | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getThemedEvents(filterDay !== undefined ? { day: filterDay } : undefined)
      .then((r) => setThemedEvents(r.data))
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filterDay]);

  const categories = useMemo(() => {
    return Array.from(
      new Set(
        themedEvents
          .map((s) => s.category?.trim())
          .filter((c): c is string => Boolean(c)),
      ),
    ).sort((a, b) => a.localeCompare(b));
  }, [themedEvents]);

  const filteredThemedEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return themedEvents.filter((themedEvent) => {
      if (filterCategory && themedEvent.category !== filterCategory) return false;
      if (!q) return true;
      const haystack = `${themedEvent.title} ${themedEvent.description ?? ""} ${themedEvent.category ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [themedEvents, query, filterCategory]);

  return (
    <div
      className={cn(
        "flex flex-col",
        "md:min-h-0 md:flex-1 md:overflow-hidden",
        // Room for the fixed mobile reserve bar above the bottom nav.
        filteredThemedEvents.length > 0 && "pb-32 md:pb-0",
      )}
      data-page="themed-events"
    >
      <div className="flex shrink-0 flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl text-ink md:text-3xl">Themed Events</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-muted">
            Themed virtual rooms — real schedules, limited seats.
          </p>
        </div>
        {ready && authed && (
          <Link href="/bookings" className="shrink-0">
            <Button size="sm" variant="secondary">
              My bookings
            </Button>
          </Link>
        )}
      </div>

      <div className="mt-4 shrink-0 space-y-2 border-b border-accent-soft/40 pb-3 md:mt-4 md:pb-3">
        <div className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-none">
          <FilterChip active={filterDay === undefined} onClick={() => setFilterDay(undefined)}>
            All days
          </FilterChip>
          {DAYS.map((label, i) => (
            <FilterChip key={label} active={filterDay === i} onClick={() => setFilterDay(i)}>
              {label}
            </FilterChip>
          ))}
        </div>

        <div className="rounded-2xl border border-accent-soft/60 bg-surface/70 p-3 shadow-[var(--shadow-soft)] md:p-3.5">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search themed events by title, theme, or description"
              aria-label="Search themed events"
              className="h-10 w-full rounded-xl border border-accent-soft/70 bg-input pl-9 pr-9 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                aria-label="Clear themed event search"
              >
                <X size={16} />
              </button>
            ) : null}
          </div>

          {categories.length > 0 && (
            <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5 scrollbar-none">
              <FilterChip
                active={filterCategory === null}
                onClick={() => setFilterCategory(null)}
                size="sm"
              >
                All themes
              </FilterChip>
              {categories.map((category) => (
                <FilterChip
                  key={category}
                  active={filterCategory === category}
                  onClick={() => setFilterCategory(category)}
                  size="sm"
                >
                  {category}
                </FilterChip>
              ))}
            </div>
          )}

          {!loading && !error && (
            <p className="mt-2 text-xs text-ink-muted">
              Showing {filteredThemedEvents.length} of {themedEvents.length} themed events
            </p>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-3 shrink-0 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {error}. Is the API running?
        </p>
      )}

      <div className="pt-4 md:flex md:min-h-0 md:flex-1 md:flex-col md:justify-center md:overflow-hidden md:pt-5">
        <ThemedEventCarousel
          themedEvents={filteredThemedEvents}
          loading={loading}
          skeletonCount={4}
          label="Browse themed event experiences"
          className="min-h-0"
          onActiveThemedEventChange={(themedEvent) => setActiveThemedEvent(themedEvent)}
        />
      </div>

      {!loading && filteredThemedEvents.length === 0 && !error && (
        <div className="mt-4 shrink-0 rounded-2xl border border-accent-soft/60 bg-surface/60 px-6 py-8 text-center">
          <p className="font-display text-lg text-ink">No themed events match your filters</p>
          <p className="mt-2 text-sm text-ink-muted">
            Try another day, theme, or keyword.
          </p>
        </div>
      )}

      {activeThemedEvent && !loading && filteredThemedEvents.length > 0 && (
        <ThemedEventMobileReserveBar
          title={activeThemedEvent.title}
          subtitle={`${activeThemedEvent.price_formatted} per seat · ${activeThemedEvent.schedule_label}`}
          href={`/themed-events/${activeThemedEvent.slug}`}
          actionLabel="Reserve"
          aboveBottomNav={ready && authed}
        />
      )}
    </div>
  );
}
