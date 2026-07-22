"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Users, Video } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DailyCall } from "@/components/video/daily-call";
import { DiscoverCard } from "@/components/discover/discover-card";
import { ParticipantFilters } from "@/components/themed-event-room/participant-filters";
import { DrawerPanel } from "@/components/chat/drawer-panel";
import { EventRemainingTime } from "@/components/themed-events/event-remaining-time";
import { api, ApiError, type ThemedEventRoom } from "@/lib/api";
import {
  EMPTY_TRAIT_FILTERS,
  ethnicityLabel,
  filterThemedEventParticipants,
  labelForTraitValue,
  type ThemedEventParticipantFilterState,
} from "@/lib/themed-event-room-filters";
import {
  BODY_TYPE_OPTIONS,
  RELIGION_OPTIONS,
} from "@/lib/profile-field-options";
import { cn } from "@/lib/utils";
import { getEcho, isEchoEnabled } from "@/lib/echo";

export default function ThemedEventRoomPage() {
  const { occurrenceId } = useParams<{ occurrenceId: string }>();
  const id = Number(occurrenceId);
  const [room, setRoom] = useState<ThemedEventRoom | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoToken, setVideoToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joiningVideo, setJoiningVideo] = useState(false);
  const [clockMs, setClockMs] = useState(() => Date.now());
  const [filterState, setFilterState] = useState<ThemedEventParticipantFilterState>({
    query: "",
    interest: "all",
    traits: { ...EMPTY_TRAIT_FILTERS },
  });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const currentUserIdRef = useRef<number | undefined>(undefined);
  const roomStartsAt = room?.occurrence.starts_at ?? null;

  useEffect(() => {
    if (!roomStartsAt) return;

    const interval = window.setInterval(() => setClockMs(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [roomStartsAt]);

  const load = useCallback(() => {
    api
      .getThemedEventRoom(id)
      .then((r) => setRoom(r.data))
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    load();
    api.getProfile().then((r) => {
      currentUserIdRef.current = r.data.user.id;
    }).catch(() => {});
  }, [id, load]);

  useEffect(() => {
    if (!id || !isEchoEnabled()) return;
    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(`themed-event-room.${id}`);
    channel.listen(
      ".room.updated",
      (payload: {
        actor_id: number;
        target_id: number;
        mutual: boolean;
        actor_name?: string;
      }) => {
        load();

        if (
          payload.target_id !== currentUserIdRef.current ||
          payload.actor_id === currentUserIdRef.current
        ) {
          return;
        }

        const name = payload.actor_name ?? "Someone";
        setNotice(
          payload.mutual
            ? `${name} is interested — it's mutual! A conversation was opened.`
            : `${name} is interested in you.`,
        );
      },
    );

    return () => {
      echo.leave(`themed-event-room.${id}`);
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
    if (!room || Date.now() < new Date(room.occurrence.starts_at).getTime() - 10_000) {
      return;
    }

    setJoiningVideo(true);
    try {
      const res = await api.getThemedEventVideo(id);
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
      const res = await api.themedEventRoomInterest(id, targetId);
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
    return filterThemedEventParticipants(participants, filterState);
  }, [room?.participants, filterState]);

  const selected = selectedId
    ? (room?.participants ?? []).find((p) => p.id === selectedId) ?? null
    : null;

  if (loading) {
    return (
      <AppShell>
        <p className="text-ink-muted">Entering themed event…</p>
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
  const joinOpensAtMs = new Date(room.occurrence.starts_at).getTime() - 10_000;
  const canJoinVideo =
    Number.isFinite(joinOpensAtMs) &&
    clockMs >= joinOpensAtMs &&
    clockMs < new Date(room.occurrence.ends_at).getTime();

  return (
    <AppShell>
      <Link
        href="/bookings"
        className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        Back to bookings
      </Link>

      <GlassPanel className="mt-3 p-4 sm:mt-5 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <Badge className={statusColors[room.occurrence.status]}>
              {room.occurrence.status}
            </Badge>
            <h1 className="font-display mt-2 text-xl leading-tight text-ink sm:mt-3 sm:text-2xl">
              {room.themed_event.title}
            </h1>
            <p className="mt-1 text-sm text-ink-muted sm:mt-2 sm:text-base">
              {room.occurrence.starts_at_label}
            </p>
          </div>

          {room.occurrence.status !== "ended" && (
            <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:min-w-[15rem]">
              {room.video_available && !videoUrl && (
                <Button
                  className="w-full gap-2"
                  onClick={joinVideo}
                  disabled={joiningVideo || !canJoinVideo}
                >
                  <Video size={18} />
                  {joiningVideo
                    ? "Connecting…"
                    : canJoinVideo
                      ? "Join video themed event"
                      : "Opens 10 seconds before start"}
                </Button>
              )}
              <EventRemainingTime
                startsAt={room.occurrence.starts_at}
                endsAt={room.occurrence.ends_at}
                status={room.occurrence.status}
                variant="prominent"
              />
            </div>
          )}
        </div>

        {notice && (
          <p
            className="mt-4 rounded-lg bg-sky/15 px-4 py-3 text-sm text-ink"
            role="alert"
          >
            {notice}
          </p>
        )}
        {error && room && (
          <p className="mt-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
        )}
      </GlassPanel>

      {showVideo && (
        <div className="mt-4 sm:mt-8">
          <DailyCall roomUrl={videoUrl} token={videoToken} />
        </div>
      )}

      <div className="mt-6 grid gap-6 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)]">
        <div>
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <h2 className="font-display text-lg text-ink sm:text-xl">People in this event</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Select someone to view their profile
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-soft/70 px-2.5 py-1 text-xs font-medium text-ink">
              <Users size={13} />
              {room.participants.length}
            </span>
          </div>

          <ParticipantFilters
            participants={room.participants}
            state={filterState}
            onChange={setFilterState}
            resultCount={filteredParticipants.length}
          />

          <div className="mt-4 grid gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4">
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
                <GlassPanel className="p-3.5 sm:p-6">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-accent-soft sm:h-14 sm:w-14">
                      {p.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.avatar_url} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
                      ) : (
                        <div className="flex h-full items-center justify-center font-display text-xl text-accent">
                          {p.first_name[0]}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-base text-ink sm:text-lg">
                        {p.first_name}
                        {p.age ? (
                          <span className="text-sm font-normal text-ink-muted">, {p.age}</span>
                        ) : null}
                      </p>
                      {p.headline && (
                        <p className="text-xs text-ink-muted line-clamp-2">{p.headline}</p>
                      )}
                      {(p.education?.religion || p.appearance?.body_type || p.ethnicity_slug) && (
                        <p className="mt-1 text-xs text-ink-muted line-clamp-1">
                          {[
                            p.education?.religion
                              ? labelForTraitValue(RELIGION_OPTIONS, p.education.religion)
                              : null,
                            p.appearance?.body_type
                              ? labelForTraitValue(BODY_TYPE_OPTIONS, p.appearance.body_type)
                              : null,
                            p.ethnicity_slug ? ethnicityLabel(p.ethnicity_slug) : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] sm:mt-3 sm:gap-2 sm:text-xs">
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

          {filteredParticipants.length === 0 && room.participants.length > 0 && (
            <GlassPanel className="mt-8 p-8 text-center text-ink-muted">
              No participants match your filters. Try clearing trait filters or broadening
              your search.
            </GlassPanel>
          )}

          {room.participants.length === 0 && (
            <GlassPanel className="mt-8 p-8 text-center text-ink-muted">
              You are the first here — others will appear as they join.
            </GlassPanel>
          )}
        </div>

        <div className="hidden self-start lg:sticky lg:top-24 lg:block">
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

      <div className="lg:hidden">
        <DrawerPanel
          open={selected !== null}
          title={selected ? `${selected.first_name}'s profile` : "Profile"}
          onClose={() => setSelectedId(null)}
        >
          {selected && (
            <div className="space-y-3">
              <DiscoverCard
                profile={selected}
                onNotNow={() => setSelectedId(null)}
                onCurious={() => expressInterest(selected.id)}
                disabled={selected.you_interested || room.occurrence.status === "ended"}
              />
              {selected.you_interested && (
                <p className="px-1 text-xs text-ink-muted">
                  Interest already sent. If it becomes mutual, you’ll see it here.
                </p>
              )}
            </div>
          )}
        </DrawerPanel>
      </div>

      <div className="h-20 md:h-6" />
    </AppShell>
  );
}
