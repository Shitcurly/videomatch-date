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
      <div className="flex min-h-0 flex-1 flex-col max-md:justify-center">
        {error && (
          <p className="mb-4 shrink-0 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <GlassPanel className="p-5 md:p-10">
          <h1 className="font-display text-2xl text-ink md:text-3xl">
            Welcome{profile?.user.first_name ? `, ${profile.user.first_name}` : ""}
          </h1>
          <p className="mt-2 text-sm text-ink-muted md:mt-3">
            Complete your identity tapestry to unlock curated introductions and themed events.
          </p>

          {profile && (
            <div className="mt-5 md:mt-8">
              <TapestryProgress
                percent={profile.completion.percent}
                sections={profile.completion.sections}
              />
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2 sm:mt-10 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link href="/discover" className="sm:w-auto">
              <Button className="w-full sm:w-auto">Today&apos;s introductions</Button>
            </Link>
            <Link href="/profile" className="sm:w-auto">
              <Button variant="secondary" className="w-full sm:w-auto">
                Edit profile
              </Button>
            </Link>
            <Link href="/messages" className="hidden sm:inline-block">
              <Button variant="ghost">Messages</Button>
            </Link>
            <Link href="/themed-events" className="hidden sm:inline-block">
              <Button variant="ghost">Themed Events</Button>
            </Link>
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
