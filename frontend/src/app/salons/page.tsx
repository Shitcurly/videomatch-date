"use client";

import { SalonsListContent } from "@/components/salons/salons-list-content";
import { PublicOrAppShell } from "@/components/app/public-or-app-shell";

export default function SalonsPage() {
  return (
    <PublicOrAppShell>
      <SalonsListContent />
    </PublicOrAppShell>
  );
}
