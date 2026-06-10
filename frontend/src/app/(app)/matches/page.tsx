"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api, ApiError, type UserMatch } from "@/lib/api";
import { usePresence } from "@/providers/presence-provider";
import { cn } from "@/lib/utils";

function formatMatchedAt(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

function sourceLabel(source: string): string {
  return source === "salon" ? "Salon" : "Discover";
}

export default function MatchesPage() {
  const { isUserOnline } = usePresence();
  const [matches, setMatches] = useState<UserMatch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getMatches()
      .then((r) => setMatches(r.data))
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
            Mutual interest
          </p>
          <h1 className="font-display text-3xl text-ink">Matches</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Everyone here expressed interest in you — and you in them.
          </p>
        </div>
        {!loading && matches.length > 0 && (
          <p className="text-sm text-ink-muted">
            {matches.length} mutual {matches.length === 1 ? "connection" : "connections"}
          </p>
        )}
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      <div className="mt-10 space-y-3">
        {loading && <p className="text-ink-muted">Loading your matches…</p>}

        {!loading && matches.length === 0 && !error && (
          <GlassPanel className="p-10 text-center">
            <Heart className="mx-auto text-accent" size={40} />
            <p className="mt-4 font-display text-xl text-ink">No mutual matches yet</p>
            <p className="mt-3 text-sm text-ink-muted">
              When you and someone both show interest — in Discover or a salon — they&apos;ll
              appear here and a conversation will open.
            </p>
            <div className="mt-6 flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
              <Link href="/discover">
                <Button>Discover introductions</Button>
              </Link>
              <Link href="/salons">
                <Button variant="secondary">Browse salons</Button>
              </Link>
            </div>
          </GlassPanel>
        )}

        {matches.map((match) => {
          const online = isUserOnline(match.other_user.id);

          return (
          <GlassPanel
            key={match.id}
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <div className="relative h-14 w-14 shrink-0">
                <div className="h-14 w-14 overflow-hidden rounded-full bg-accent-soft">
                  {match.other_user.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={match.other_user.avatar_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-display text-xl text-accent">
                      {match.other_user.first_name[0]}
                    </div>
                  )}
                </div>
                {online && (
                  <span
                    className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-surface bg-sage"
                    title="Online now"
                    aria-label="Online now"
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-lg text-ink">{match.other_user.first_name}</p>
                  {online && (
                    <span className="text-xs text-sage">Online</span>
                  )}
                  <Badge
                    className={cn(
                      "text-xs",
                      match.source === "salon"
                        ? "bg-sky/25 text-ink"
                        : "bg-sage/25 text-ink",
                    )}
                  >
                    {sourceLabel(match.source)}
                  </Badge>
                </div>
                {match.other_user.headline && (
                  <p className="mt-1 line-clamp-1 text-sm text-ink-muted">
                    {match.other_user.headline}
                  </p>
                )}
                <p className="mt-1 text-xs text-ink-muted">
                  Matched {formatMatchedAt(match.matched_at)}
                </p>
              </div>
            </div>

            {match.conversation_id ? (
              <Link href={`/messages/${match.conversation_id}`} className="shrink-0">
                <Button size="sm" className="gap-2 w-full sm:w-auto">
                  <MessageCircle size={16} />
                  Open chat
                </Button>
              </Link>
            ) : (
              <Link href="/messages" className="shrink-0">
                <Button size="sm" variant="secondary" className="w-full sm:w-auto">
                  View messages
                </Button>
              </Link>
            )}
          </GlassPanel>
          );
        })}
      </div>
    </AppShell>
  );
}
