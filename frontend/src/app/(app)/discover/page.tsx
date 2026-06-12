"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { DiscoverCard } from "@/components/discover/discover-card";
import { api, ApiError, type DiscoverProfile } from "@/lib/api";

export default function DiscoverPage() {
  const [profiles, setProfiles] = useState<DiscoverProfile[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchNotice, setMatchNotice] = useState<string | null>(null);
  const [matchConversationId, setMatchConversationId] = useState<number | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .getDiscoverToday()
      .then((r) => {
        setProfiles(r.data);
        setIndex(0);
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const current = profiles[index];

  async function handleAction(action: "curious" | "not_now") {
    if (!current) return;
    setActing(true);
    setMatchNotice(null);
    setMatchConversationId(null);
    try {
      const res = await api.discoverAction(current.id, action);
      if (res.match?.matched) {
        setMatchNotice("Mutual interest! View them in Matches or start chatting.");
        setMatchConversationId(res.match.conversation_id ?? null);
      }
      setIndex((i) => i + 1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Action failed");
    } finally {
      setActing(false);
    }
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
            Today&apos;s introductions
          </p>
          <h1 className="font-display text-3xl text-ink">Discover</h1>
          <p className="mt-2 text-sm text-ink-muted">
            A few curated profiles — no infinite swiping.
          </p>
        </div>
        <Link href="/messages">
          <Button variant="secondary">Messages</Button>
        </Link>
      </div>

      {matchNotice && (
        <GlassPanel className="mt-6 p-4 flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-ink">
            <Sparkles className="text-accent" size={20} />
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
        <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      <div className="mt-10 max-w-md mx-auto">
        {loading && <p className="text-center text-ink-muted">Loading introductions…</p>}

        {!loading && current && (
          <DiscoverCard
            profile={current}
            onCurious={() => handleAction("curious")}
            onNotNow={() => handleAction("not_now")}
            disabled={acting}
          />
        )}

        {!loading && !current && (
          <GlassPanel className="p-10 text-center">
            <p className="font-display text-xl text-ink">You are caught up</p>
            <p className="mt-3 text-sm text-ink-muted">
              Check back tomorrow for new curated introductions, or join a salon.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link href="/salons">
                <Button>Browse salons</Button>
              </Link>
              <Button variant="ghost" onClick={load}>
                Refresh
              </Button>
            </div>
          </GlassPanel>
        )}

        {!loading && profiles.length > 0 && (
          <p className="mt-4 text-center text-xs text-ink-muted">
            {index + 1} of {profiles.length} today
          </p>
        )}
      </div>
    </AppShell>
  );
}
