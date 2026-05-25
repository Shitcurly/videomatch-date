"use client";

import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { AppShell } from "@/components/app/app-shell";
import { SalonsListContent } from "@/components/salons/salons-list-content";
import { isAuthenticated } from "@/lib/auth";

export default function SalonsPage() {
  const authed = isAuthenticated();

  if (authed) {
    return (
      <AppShell>
        <SalonsListContent />
      </AppShell>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <div className="mx-auto max-w-6xl px-6">
          <SalonsListContent />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
