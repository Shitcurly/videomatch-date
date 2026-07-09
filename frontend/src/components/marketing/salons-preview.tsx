"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SalonCarousel } from "@/components/salons/salon-carousel";
import { Button } from "@/components/ui/button";
import { api, type Salon } from "@/lib/api";

export function SalonsPreview() {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getSalons()
      .then((r) => setSalons(r.data))
      .catch(() => setSalons([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="salons" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
              Salons
            </p>
            <h2 className="font-display mt-4 text-3xl text-ink md:text-4xl">
              Upcoming experiences
            </h2>
            <p className="mt-3 max-w-lg text-ink-muted">
              Real schedules only — reserve your seat in curated virtual rooms.
            </p>
          </div>
          <Link href="/salons">
            <Button variant="secondary">View all salons</Button>
          </Link>
        </div>

        <div className="mt-12 -mx-2 sm:mx-0">
          <SalonCarousel
            salons={salons}
            loading={loading}
            label="Featured salon experiences"
          />
        </div>
      </div>
    </section>
  );
}
