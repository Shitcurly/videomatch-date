"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Heart, Search, Users, Video, X } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DailyCall } from "@/components/video/daily-call";
import { DiscoverCard } from "@/components/discover/discover-card";
import { api, ApiError, type SalonRoom } from "@/lib/api";
import { cn } from "@/lib/utils";
import { getEcho, isEchoEnabled } from "@/lib/echo";

export default function SalonRoomPage() {
  const { occurrenceId } = useParams<{ occurrenceId: string }>();
  const id = Number(occurrenceId);
  const [room, setRoom] = useState<SalonRoom | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoToken, setVideoToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joiningVideo, setJoiningVideo] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "interested" | "mutual">("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = useCallback(() => {
    api
      .getSalonRoom(id)
      .then((r) => setRoom(r.data))
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    load();
  }, [id, load]);

  useEffect(() => {
    if (!id || !isEchoEnabled()) return;
    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(`salon-room.${id}`);
    channel.listen(".room.updated", () => load());

    return () => {
      echo.leave(`salon-room.${id}`);
    };
  }, [id, load]);

  useEffect(() => {
    if (!room || room.occurrence.status === "ended") return;
    if (!isEchoEnabled()) {
      const interval = setInterval(load, 8000);
      return () => clearInterval(interval);
    }
  }, [room, load]);

  async function joinVideo() {
    setJoiningVideo(true);
    try {
      const res = await api.getSalonVideo(id);
      if (res.data?.room_url) {
        setVideoUrl(res.data.room_url);
        setVideoToken(res.data.token);
      } else {
        setError(res.message ?? "Video room not available. Configure DAILY_API_KEY.");
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Video failed");
    } finally {
      setJoiningVideo(false);
    }
  }

  async function expressInterest(targetId: number) {
    try {
      const res = await api.salonRoomInterest(id, targetId);
      setNotice(res.message);
      if (res.match?.conversation_id) {
        setNotice("Mutual interest! A conversation was opened.");
      }
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed");
    }
  }

  const filteredParticipants = useMemo(() => {
    const participants = room?.participants ?? [];
    const q = query.trim().toLowerCase();
    return participants
      .filter((p) => {
        if (filter === "mutual") return p.mutual;
        if (filter === "interested") return p.interested_in_you;
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        const hay = `${p.first_name} ${p.headline ?? ""}`.toLowerCase();
        return hay.includes(q);
      });
  }, [room?.participants, query, filter]);

  const selected = selectedId
    ? (room?.participants ?? []).find((p) => p.id === selectedId) ?? null
    : null;

  if (loading) {
    return (
      <AppShell>
        <p className="text-ink-muted">Entering salon…</p>
      </AppShell>
    );
  }

  if (error && !room) {
    return (
      <AppShell>
        <p className="text-danger">{error}</p>
        <Link href="/bookings" className="mt-4 inline-block">
          <Button variant="secondary">My bookings</Button>
        </Link>
      </AppShell>
    );
  }

  if (!room) return null;

  const statusColors = {
    lobby: "bg-sky/30 text-ink",
    live: "bg-sage/30 text-ink",
    ended: "bg-accent-soft text-ink-muted",
  };

  const showVideo =
    videoUrl && (room.occurrence.status === "live" || room.occurrence.status === "lobby");

  return (
    <AppShell>
      <Link
        href="/bookings"
        className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        My bookings
      </Link>

      <GlassPanel className="mt-6 p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge className={statusColors[room.occurrence.status]}>
              {room.occurrence.status}
            </Badge>
            <h1 className="font-display mt-3 text-2xl text-ink">{room.salon.title}</h1>
            <p className="mt-2 text-ink-muted">{room.occurrence.starts_at_label}</p>
          </div>
          {room.video_available && room.occurrence.status !== "ended" && !videoUrl && (
            <Button className="gap-2" onClick={joinVideo} disabled={joiningVideo}>
              <Video size={18} />
              {joiningVideo ? "Connecting…" : "Join video salon"}
            </Button>
          )}
        </div>

        {notice && (
          <p className="mt-4 rounded-lg bg-muted-fill px-4 py-3 text-sm text-ink">{notice}</p>
        )}
        {error && room && (
          <p className="mt-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
        )}
      </GlassPanel>

      {showVideo && (
        <div className="mt-8">
          <DailyCall roomUrl={videoUrl} token={videoToken} />
        </div>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)]">
        <div>
          <p className="text-sm text-ink-muted flex items-center gap-2">
            <Users size={16} />
            {room.participants.length} participants in lobby
          </p>

          <GlassPanel className="mt-4 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search participants…"
                  className="h-10 w-full rounded-xl border border-accent-soft/60 bg-input pl-9 pr-9 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={filter === "all" ? "primary" : "secondary"}
                  onClick={() => setFilter("all")}
                >
                  All
                </Button>
                <Button
                  size="sm"
                  variant={filter === "interested" ? "primary" : "secondary"}
                  onClick={() => setFilter("interested")}
                >
                  Interested
                </Button>
                <Button
                  size="sm"
                  variant={filter === "mutual" ? "primary" : "secondary"}
                  onClick={() => setFilter("mutual")}
                >
                  Mutual
                </Button>
              </div>
            </div>

            <p className="mt-3 text-xs text-ink-muted">
              Tip: click a participant to open the discover card.
            </p>
          </GlassPanel>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {filteredParticipants.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={cn(
                  "text-left",
                  selectedId === p.id && "ring-2 ring-accent/40 rounded-2xl",
                )}
              >
                <GlassPanel className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-full bg-accent-soft overflow-hidden">
                      {p.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.avatar_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center font-display text-xl text-accent">
                          {p.first_name[0]}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-lg text-ink">{p.first_name}</p>
                      {p.headline && (
                        <p className="text-xs text-ink-muted line-clamp-2">{p.headline}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    {p.mutual && (
                      <span className="rounded-full bg-sage/25 px-2.5 py-1 text-sage font-medium">
                        Mutual
                      </span>
                    )}
                    {p.interested_in_you && !p.mutual && (
                      <span className="rounded-full bg-accent-soft px-2.5 py-1 text-ink">
                        Interested in you
                      </span>
                    )}
                    {p.you_interested && !p.mutual && (
                      <span className="rounded-full bg-muted-fill px-2.5 py-1 text-ink-muted">
                        Interest sent
                      </span>
                    )}
                  </div>
                </GlassPanel>
              </button>
            ))}
          </div>

          {filteredParticipants.length === 0 && (
            <GlassPanel className="mt-8 p-8 text-center text-ink-muted">
              No participants match your search.
            </GlassPanel>
          )}

          {room.participants.length === 0 && (
            <GlassPanel className="mt-8 p-8 text-center text-ink-muted">
              You are the first here — others will appear as they join.
            </GlassPanel>
          )}
        </div>

        <div className="lg:sticky lg:top-24 self-start">
          {selected ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-ink">Discover</p>
                <Button size="sm" variant="secondary" onClick={() => setSelectedId(null)}>
                  Close
                </Button>
              </div>
              <DiscoverCard
                profile={selected}
                onNotNow={() => setSelectedId(null)}
                onCurious={() => expressInterest(selected.id)}
                disabled={selected.you_interested || room.occurrence.status === "ended"}
              />
              {selected.you_interested && (
                <p className="text-xs text-ink-muted">
                  You already expressed interest. If it becomes mutual, you’ll see it here.
                </p>
              )}
            </div>
          ) : (
            <GlassPanel className="p-6">
              <p className="font-display text-lg text-ink">Discover card</p>
              <p className="mt-2 text-sm text-ink-muted">
                Select a participant to view their intro reel, highlights, and send interest.
              </p>
            </GlassPanel>
          )}
        </div>
      </div>

      {/* Legacy footer spacing */}
      <div className="h-6" />

      {/* (kept for spacing continuity) */}
      <p className="sr-only">
        <Users size={16} />
        {room.participants.length} participants in lobby
      </p>
    </AppShell>
  );
}
