"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { TapestryProgress } from "@/components/profile/tapestry-progress";
import { api, ApiError, type ProfileData } from "@/lib/api";

export default function DashboardPage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getProfile()
      .then((r) => setProfile(r.data))
      .catch((e: ApiError) => setError(e.message));
  }, []);

  const percent = profile?.completion.percent ?? 0;

  return (
    <AppShell completionPercent={percent}>
      {error && (
        <p className="mb-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      <GlassPanel className="p-8 md:p-10">
        <h1 className="font-display text-3xl text-ink">
          Welcome{profile?.user.first_name ? `, ${profile.user.first_name}` : ""}
        </h1>
        <p className="mt-3 text-ink-muted">
          Complete your identity tapestry to unlock curated introductions and salons.
        </p>

        {profile && (
          <div className="mt-8">
            <TapestryProgress
              percent={profile.completion.percent}
              sections={profile.completion.sections}
            />
          </div>
        )}

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/discover">
            <Button>Today&apos;s introductions</Button>
          </Link>
          <Link href="/profile">
            <Button variant="secondary">Edit profile</Button>
          </Link>
          <Link href="/messages">
            <Button variant="ghost">Messages</Button>
          </Link>
          <Link href="/salons">
            <Button variant="ghost">Salons</Button>
          </Link>
        </div>
      </GlassPanel>
    </AppShell>
  );
}
