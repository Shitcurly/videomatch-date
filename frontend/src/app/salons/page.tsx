"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SalonCard } from "@/components/salons/salon-card";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Salon } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function SalonsPage() {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [filterDay, setFilterDay] = useState<number | undefined>();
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

  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <div className="mx-auto max-w-6xl px-6">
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

          {error && (
            <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
              {error}. Is the API running?
            </p>
          )}

          {loading ? (
            <p className="mt-12 text-ink-muted">Loading salons…</p>
          ) : (
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {salons.map((salon) => (
                <SalonCard key={salon.id} salon={salon} />
              ))}
            </div>
          )}

          {!loading && salons.length === 0 && !error && (
            <p className="mt-12 text-ink-muted">No salons scheduled for this day.</p>
          )}

          {!isAuthenticated() && (
            <div className="mt-16 text-center">
              <Link href="/register">
                <Button size="lg">Create account to reserve</Button>
              </Link>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
