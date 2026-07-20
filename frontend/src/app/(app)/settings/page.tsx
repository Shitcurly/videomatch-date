"use client";

import Link from "next/link";
import { AppShell } from "@/components/app/app-shell";
import { AppearanceSettings } from "@/components/theme/appearance-settings";
import { DatingPreferences } from "@/components/settings/dating-preferences";
import { SetPasswordSettings } from "@/components/settings/set-password-settings";
import { SupportForm } from "@/components/settings/support-form";
import { GlassPanel } from "@/components/ui/glass-panel";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-sm text-ink-muted">Settings</p>
        <h1 className="font-display mt-1 text-3xl text-ink">Preferences</h1>
        <p className="mt-2 max-w-lg text-ink-muted">
          Personalize how VideoMatch looks and feels on your device.
        </p>
      </div>

      <GlassPanel className="p-6 md:p-8">
        <AppearanceSettings />
      </GlassPanel>

      <DatingPreferences />

      <GlassPanel className="mt-6 p-6 md:p-8">
        <h2 className="font-display text-xl text-ink">Membership</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Upgrade to Member or Atelier for unlimited themed events and premium features.
        </p>
        <Link
          href="/settings/membership"
          className="mt-4 inline-flex text-sm font-medium text-accent hover:underline"
        >
          Manage membership →
        </Link>
      </GlassPanel>

      <SetPasswordSettings />

      <SupportForm />

      <p className="mt-8 text-center text-sm text-ink-muted">
        <Link href="/profile" className="text-accent hover:underline">
          Back to profile
        </Link>
      </p>
    </AppShell>
  );
}
