"use client";

import { useParams } from "next/navigation";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { AppShell } from "@/components/app/app-shell";
import { SalonDetailContent } from "@/components/salons/salon-detail-content";
import { isAuthenticated } from "@/lib/auth";

export default function SalonDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const authed = isAuthenticated();

  if (authed) {
    return (
      <AppShell>
        <SalonDetailContent slug={slug} />
      </AppShell>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <div className="mx-auto max-w-4xl px-6">
          <SalonDetailContent slug={slug} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
