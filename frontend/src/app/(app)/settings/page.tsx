"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Crown, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppearanceSettings } from "@/components/theme/appearance-settings";
import { DatingPreferences } from "@/components/settings/dating-preferences";
import { SetPasswordSettings } from "@/components/settings/set-password-settings";
import { SupportForm } from "@/components/settings/support-form";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api, type MembershipStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

function MembershipHubCard() {
  const [membership, setMembership] = useState<MembershipStatus | null>(null);

  useEffect(() => {
    api
      .getMembership()
      .then((r) => setMembership(r.data))
      .catch(() => setMembership(null));
  }, []);

  const tier = membership?.tier ?? "guest";
  const isPaid = membership?.is_paid ?? false;
  const Icon = tier === "atelier" ? Crown : Sparkles;

  return (
    <GlassPanel className="mt-6 overflow-hidden p-0">
      <div
        className={cn(
          "flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8",
          isPaid
            ? "bg-gradient-to-br from-accent/12 via-surface/90 to-surface/70"
            : "bg-surface/80",
        )}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <Icon size={18} aria-hidden />
            </span>
            <h2 className="font-display text-xl text-ink">Membership</h2>
            {membership && (
              <Badge variant={isPaid ? "accent" : "muted"}>
                {membership.tier_label}
              </Badge>
            )}
          </div>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
            {isPaid
              ? "Manage your plan, renewals, and billing in one place."
              : "Upgrade to Member or Atelier for unlimited themed events and premium features."}
          </p>
        </div>

        <Link href="/settings/membership" className="shrink-0">
          <Button
            variant={isPaid ? "secondary" : "primary"}
            size="sm"
            className="gap-1.5"
          >
            {isPaid ? "Manage plan" : "View plans"}
            <ArrowRight size={14} aria-hidden />
          </Button>
        </Link>
      </div>
    </GlassPanel>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <div data-page="settings">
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

      <MembershipHubCard />

      <SetPasswordSettings />

      <SupportForm />

      <p className="mt-8 text-center text-sm text-ink-muted">
        <Link href="/profile" className="text-accent hover:underline">
          Back to profile
        </Link>
      </p>
      </div>
    </AppShell>
  );
}
