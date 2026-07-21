"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  filterTodayThemedEvents,
  TodayThemedEventsFlowBar,
} from "@/components/themed-events/today-themed-events-flow-bar";
import { api, type ThemedEvent } from "@/lib/api";

/**
 * Browse surfaces where a today-events shortcut helps without interrupting
 * focused flows (chat thread, live room, settings forms).
 */
function shouldShowTodayBar(pathname: string): boolean {
  if (
    pathname === "/dashboard" ||
    pathname === "/discover" ||
    pathname === "/matches" ||
    pathname === "/bookings" ||
    pathname === "/messages" ||
    pathname === "/themed-events"
  ) {
    return true;
  }
  return false;
}

/**
 * Shell-level today events rail. Fetches once and only renders on relevant
 * browse pages. When today is empty, the rail explains that and links to the
 * upcoming schedule instead of disappearing.
 */
export function AppTodayEventsBar() {
  const pathname = usePathname();
  const [events, setEvents] = useState<ThemedEvent[]>([]);
  const [ready, setReady] = useState(false);

  const visible = shouldShowTodayBar(pathname);

  useEffect(() => {
    let cancelled = false;
    api
      .getThemedEvents()
      .then((r) => {
        if (!cancelled) setEvents(r.data);
      })
      .catch(() => {
        if (!cancelled) setEvents([]);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const todayEvents = useMemo(
    () => filterTodayThemedEvents(events),
    [events],
  );

  if (!visible || !ready) return null;

  return (
    <TodayThemedEventsFlowBar
      events={todayEvents}
      variant="shell"
      className="mb-3 sm:mb-4"
    />
  );
}
