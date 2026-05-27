"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { SalonCard } from "@/components/salons/salon-card";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Salon } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SalonsListContent() {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [filterDay, setFilterDay] = useState<number | undefined>();
  const [query, setQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getSalons(filterDay !== undefined ? { day: filterDay } : undefined)
      .then((r) => setSalons(r.data))
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filterDay]);

  const categories = useMemo(() => {
    return Array.from(
      new Set(
        salons
          .map((s) => s.category?.trim())
          .filter((c): c is string => Boolean(c)),
      ),
    ).sort((a, b) => a.localeCompare(b));
  }, [salons]);

  const filteredSalons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return salons.filter((salon) => {
      if (filterCategory && salon.category !== filterCategory) return false;
      if (!q) return true;
      const haystack = `${salon.title} ${salon.description ?? ""} ${salon.category ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [salons, query, filterCategory]);

  return (
    <>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl text-ink">Salons</h1>
          <p className="mt-3 max-w-xl text-ink-muted">
            Themed virtual rooms — real schedules, limited seats.
          </p>
        </div>
        {isAuthenticated() && (
          <Link href="/bookings">
            <Button variant="secondary">My bookings</Button>
          </Link>
        )}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterDay(undefined)}
          className={`rounded-full px-4 py-1.5 text-sm ${
            filterDay === undefined
              ? "bg-accent text-ink"
              : "bg-accent-soft/60 text-ink-muted"
          }`}
        >
          All
        </button>
        {DAYS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setFilterDay(i)}
            className={`rounded-full px-4 py-1.5 text-sm ${
              filterDay === i
                ? "bg-accent text-ink"
                : "bg-accent-soft/60 text-ink-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-accent-soft/60 bg-surface/70 p-4">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search salons by title, theme, or description"
            className="h-11 w-full rounded-xl border border-accent-soft/70 bg-input pl-9 pr-9 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
              aria-label="Clear salon search"
            >
              <X size={16} />
            </button>
          ) : null}
        </div>

        {categories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterCategory(null)}
              className={`rounded-full px-3 py-1.5 text-xs ${
                filterCategory === null
                  ? "bg-accent text-ink"
                  : "bg-accent-soft/60 text-ink-muted"
              }`}
            >
              All themes
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setFilterCategory(category)}
                className={`rounded-full px-3 py-1.5 text-xs ${
                  filterCategory === category
                    ? "bg-accent text-ink"
                    : "bg-accent-soft/60 text-ink-muted"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {!loading && !error && (
          <p className="mt-3 text-xs text-ink-muted">
            Showing {filteredSalons.length} of {salons.length} salons
          </p>
        )}
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}. Is the API running?
        </p>
      )}

      {loading ? (
        <p className="mt-12 text-ink-muted">Loading salons…</p>
      ) : (
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredSalons.map((salon) => (
            <SalonCard key={salon.id} salon={salon} />
          ))}
        </div>
      )}

      {!loading && filteredSalons.length === 0 && !error && (
        <p className="mt-12 text-ink-muted">
          No salons match your filters. Try another day, theme, or keyword.
        </p>
      )}

      {!isAuthenticated() && (
        <div className="mt-16 text-center">
          <Link href="/register">
            <Button size="lg">Create account to reserve</Button>
          </Link>
        </div>
      )}
    </>
  );
}
