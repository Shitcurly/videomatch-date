"use client";

import { ThemedEventsListContent } from "@/components/themed-events/themed-events-list-content";
import { PublicOrAppShell } from "@/components/app/public-or-app-shell";

export default function ThemedEventsPage() {
  return (
    <PublicOrAppShell>
      <ThemedEventsListContent />
    </PublicOrAppShell>
  );
}
