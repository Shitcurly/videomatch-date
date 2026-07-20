"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, X, Sparkles, MessageCircle, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MatchProfileModal } from "@/components/matches/match-profile-modal";
import { mediaUrl } from "@/lib/media-url";
import {
  api,
  ApiError,
  type DiscoverProfile,
  type UserMatch,
} from "@/lib/api";

type PreviewState =
  | { kind: "match"; profile: DiscoverProfile; conversationId: number | null }
  | { kind: "like"; profile: DiscoverProfile };

function Avatar({ src, name }: { src: string | null; name: string }) {
  const url = mediaUrl(src);
  return (
    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-accent-soft">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-2xl text-accent">
          {name.charAt(0).toUpperCase()}
        </div>
      )}
    </div>
  );
}

function nameWithAge(first: string, age?: number | null): string {
  return age ? `${first}, ${age}` : first;
}

export default function MatchesPage() {
  const [likes, setLikes] = useState<DiscoverProfile[]>([]);
  const [matches, setMatches] = useState<UserMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actingId, setActingId] = useState<number | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  const loadMatches = useCallback(
    () => api.getMatches().then((r) => setMatches(r.data)),
    [],
  );

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([api.getLikes(), api.getMatches()])
      .then(([l, m]) => {
        setLikes(l.data);
        setMatches(m.data);
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function respond(profile: DiscoverProfile, action: "curious" | "not_now") {
    setActingId(profile.id);
    setNotice(null);
    try {
      const res = await api.discoverAction(profile.id, action);
      setLikes((prev) => prev.filter((p) => p.id !== profile.id));
      if (action === "curious" && res.match?.matched) {
        setNotice(`It's a match with ${profile.first_name}! Say hello.`);
        await loadMatches();
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Action failed");
    } finally {
      setActingId(null);
    }
  }

  return (
    <AppShell>
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
          Your connections
        </p>
        <h1 className="font-display text-3xl text-ink">Matches</h1>
        <p className="mt-2 text-sm text-ink-muted">
          People who liked you, and everyone you&apos;ve mutually matched with.
        </p>
      </div>

      {notice && (
        <GlassPanel className="mt-6 flex items-center gap-2 p-4 text-ink">
          <Sparkles className="text-accent" size={20} />
          {notice}
        </GlassPanel>
      )}
      {error && (
        <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      {loading && <p className="mt-10 text-center text-ink-muted">Loading…</p>}

      {!loading && (
        <>
          {/* Likes You */}
          <section className="mt-10">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl text-ink">Likes you</h2>
              {likes.length > 0 && (
                <span className="text-sm text-ink-muted">{likes.length} waiting</span>
              )}
            </div>

            {likes.length === 0 ? (
              <GlassPanel className="mt-4 p-8 text-center text-sm text-ink-muted">
                No one new yet. Keep sharing interest in Discover and themed events — admirers
                show up here.
              </GlassPanel>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {likes.map((p) => (
                  <GlassPanel key={p.id} className="p-5">
                    <button
                      type="button"
                      onClick={() => setPreview({ kind: "like", profile: p })}
                      className="flex w-full items-start gap-4 text-left"
                    >
                      <Avatar src={p.avatar_url} name={p.first_name} />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-lg text-ink">
                          {nameWithAge(p.first_name, p.age)}
                        </p>
                        {p.headline && (
                          <p className="line-clamp-2 text-sm text-ink-muted">
                            {p.headline}
                          </p>
                        )}
                        <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-medium text-accent">
                          View profile
                          <ChevronRight size={13} />
                        </span>
                      </div>
                    </button>
                    <div className="mt-4 flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1 gap-1.5 text-ink-muted"
                        disabled={actingId === p.id}
                        onClick={() => respond(p, "not_now")}
                      >
                        <X size={16} />
                        Pass
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 gap-1.5"
                        disabled={actingId === p.id}
                        onClick={() => respond(p, "curious")}
                      >
                        <Heart size={16} />
                        Like back
                      </Button>
                    </div>
                  </GlassPanel>
                ))}
              </div>
            )}
          </section>

          {/* Your matches */}
          <section className="mt-12">
            <h2 className="font-display text-xl text-ink">Your matches</h2>

            {matches.length === 0 ? (
              <GlassPanel className="mt-4 flex flex-col items-center p-10 text-center">
                <MessageCircle className="text-accent" size={36} />
                <p className="mt-4 text-sm text-ink-muted">No matches yet</p>
                <Link href="/discover" className="mt-6 inline-block">
                  <Button>Discover introductions</Button>
                </Link>
              </GlassPanel>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {matches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setPreview({
                        kind: "match",
                        profile: m.other_user,
                        conversationId: m.conversation_id,
                      })
                    }
                    className="block w-full text-left"
                  >
                    <GlassPanel className="p-5 transition-colors hover:bg-ink/[0.03]">
                      <div className="flex items-center gap-4">
                        <Avatar
                          src={m.other_user.avatar_url}
                          name={m.other_user.first_name}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-display text-lg text-ink">
                              {nameWithAge(m.other_user.first_name, m.other_user.age)}
                            </p>
                            {!m.has_messages && (
                              <Badge className="bg-accent-soft text-accent">New</Badge>
                            )}
                          </div>
                          <p className="text-xs capitalize text-ink-muted">
                            {m.source} match
                          </p>
                        </div>
                        <ChevronRight size={18} className="shrink-0 text-ink-muted" />
                      </div>
                    </GlassPanel>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <MatchProfileModal
        profile={preview?.profile ?? null}
        conversationId={
          preview?.kind === "match" ? preview.conversationId : undefined
        }
        onLikeBack={
          preview?.kind === "like"
            ? async () => {
                const p = preview.profile;
                await respond(p, "curious");
                setPreview(null);
              }
            : undefined
        }
        likeBackBusy={
          preview?.kind === "like" && actingId === preview.profile.id
        }
        onClose={() => setPreview(null)}
      />
    </AppShell>
  );
}
