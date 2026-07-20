"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { DiscoverDeck } from "@/components/discover/discover-deck";
import { api, ApiError, type DiscoverProfile } from "@/lib/api";

export default function DiscoverPage() {
  const [profiles, setProfiles] = useState<DiscoverProfile[]>([]);
  const [actingId, setActingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [matchNotice, setMatchNotice] = useState<string | null>(null);
  const [matchConversationId, setMatchConversationId] = useState<number | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .getDiscoverToday()
      .then((r) => setProfiles(r.data))
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remaining = profiles.length;

  async function handleAction(profile: DiscoverProfile, action: "curious" | "not_now") {
    setActingId(profile.id);
    setMatchNotice(null);
    setMatchConversationId(null);
    try {
      const res = await api.discoverAction(profile.id, action);
      if (action === "curious" && res.match?.matched) {
        setMatchNotice(
          `Mutual interest with ${profile.first_name}! View them in Matches or start chatting.`,
        );
        setMatchConversationId(res.match.conversation_id ?? null);
      }
      // Remove the acted profile so the flow reflows around it.
      setProfiles((prev) => prev.filter((p) => p.id !== profile.id));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Action failed");
    } finally {
      setActingId(null);
    }
  }

  return (
    <AppShell>
      <div data-page="discover" className="flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
              Today&apos;s introductions
            </p>
            <h1 className="font-display text-2xl text-ink sm:text-3xl">Discover</h1>
            <p className="mt-1 text-sm text-ink-muted sm:mt-2">
              {!loading && remaining > 0
                ? `${remaining} curated ${remaining === 1 ? "profile" : "profiles"} — no infinite swiping.`
                : "A few curated profiles — no infinite swiping."}
            </p>
          </div>
          <Link href="/messages" className="hidden sm:block">
            <Button variant="secondary">Messages</Button>
          </Link>
        </div>

        {matchNotice && (
          <GlassPanel className="mt-4 flex flex-col gap-3 p-4 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-2 text-ink">
              <Sparkles className="shrink-0 text-accent" size={20} />
              {matchNotice}
            </span>
            <div className="flex gap-2">
              <Link href="/messages">
                <Button size="sm" variant="secondary">
                  Messages
                </Button>
              </Link>
              {matchConversationId ? (
                <Link href={`/messages/${matchConversationId}`}>
                  <Button size="sm">Open chat</Button>
                </Link>
              ) : (
                <Link href="/messages">
                  <Button size="sm">Open chat</Button>
                </Link>
              )}
            </div>
          </GlassPanel>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger sm:mt-6">
            {error}
          </p>
        )}

        {loading && (
          <p className="py-10 text-center text-ink-muted">Loading introductions…</p>
        )}

        {!loading && remaining > 0 && (
          <DiscoverDeck
            className="mt-4 max-md:min-h-0 max-md:flex-1 sm:mt-6"
            profiles={profiles}
            onAction={handleAction}
            actingId={actingId}
          />
        )}

        {!loading && remaining === 0 && (
          <GlassPanel className="mx-auto mt-6 max-w-md p-8 text-center sm:p-10">
            <p className="font-display text-xl text-ink">You are caught up</p>
            <p className="mt-3 text-sm text-ink-muted">
              Check back tomorrow for new curated introductions, or join a themed event.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link href="/themed-events">
                <Button>Browse themed events</Button>
              </Link>
              <Button variant="ghost" onClick={load}>
                Refresh
              </Button>
            </div>
          </GlassPanel>
        )}
      </div>
    </AppShell>
  );
}
