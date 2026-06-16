import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { MembershipSettingsContent } from "@/components/settings/membership-settings";

export default function MembershipSettingsPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <p className="text-ink-muted">Loading membership…</p>
        </AppShell>
      }
    >
      <MembershipSettingsContent />
    </Suspense>
  );
}
