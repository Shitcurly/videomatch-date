"use client";

import { useParams } from "next/navigation";
import { PublicOrAppShell } from "@/components/app/public-or-app-shell";
import { ThemedEventDetailContent } from "@/components/themed-events/themed-event-detail-content";

export default function ThemedEventDetailPage() {
  const { slug } = useParams<{ slug: string }>();

  return (
    <PublicOrAppShell guestMaxWidth="4xl">
      <ThemedEventDetailContent slug={slug} />
    </PublicOrAppShell>
  );
}
