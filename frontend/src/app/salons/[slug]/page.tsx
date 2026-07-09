"use client";

import { useParams } from "next/navigation";
import { PublicOrAppShell } from "@/components/app/public-or-app-shell";
import { SalonDetailContent } from "@/components/salons/salon-detail-content";

export default function SalonDetailPage() {
  const { slug } = useParams<{ slug: string }>();

  return (
    <PublicOrAppShell guestMaxWidth="4xl">
      <SalonDetailContent slug={slug} />
    </PublicOrAppShell>
  );
}
