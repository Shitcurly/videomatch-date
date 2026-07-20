"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ThemedEventCarousel } from "@/components/themed-events/themed-event-carousel";
import { Button } from "@/components/ui/button";
import { api, type ThemedEvent } from "@/lib/api";

export function ThemedEventsPreview() {
  const [themedEvents, setThemedEvents] = useState<ThemedEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getThemedEvents()
      .then((r) => setThemedEvents(r.data))
      .catch(() => setThemedEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="themed-events" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
              Themed Events
            </p>
            <h2 className="font-display mt-4 text-3xl text-ink md:text-4xl">
              Upcoming experiences
            </h2>
            <p className="mt-3 max-w-lg text-ink-muted">
              Real schedules only — reserve your seat in curated virtual rooms.
            </p>
          </div>
          <Link href="/themed-events">
            <Button variant="secondary">View all themed events</Button>
          </Link>
        </div>

        <div className="mt-12 -mx-2 sm:mx-0">
          <ThemedEventCarousel
            themedEvents={themedEvents}
            loading={loading}
            label="Featured themed event experiences"
          />
        </div>
      </div>
    </section>
  );
}
