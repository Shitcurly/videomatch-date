"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Sparkles, Users, Video } from "lucide-react";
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
import { themedEventImageUrl } from "@/lib/themed-event-images";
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
    api
      .getProfile()
      .then((r) => {
        currentUserIdRef.current = r.data.user.id;
      })
      .catch(() => {});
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

  // Keep selection valid when the list changes.
  useEffect(() => {
    if (selectedId == null) return;
    const stillVisible = filteredParticipants.some((p) => p.id === selectedId);
    if (!stillVisible) setSelectedId(null);
  }, [filteredParticipants, selectedId]);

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

  const imageSrc = themedEventImageUrl(
    room.themed_event.slug,
    room.themed_event.image_url,
  );

  return (
    <AppShell>
      <div data-page="themed-event-room" className="mx-auto max-w-6xl">
        <Link
          href="/bookings"
          className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft size={16} />
          Back to bookings
        </Link>

        {/* Media-led room hero */}
        <GlassPanel className="mt-3 overflow-hidden p-0 sm:mt-4">
          <div className="grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="relative aspect-[16/10] bg-surface-tint md:aspect-auto md:min-h-[17rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageSrc}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
                decoding="async"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/10 to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-surface/80" />
              <div className="absolute left-3 top-3 md:left-4 md:top-4">
                <Badge className={statusColors[room.occurrence.status]}>
                  {room.occurrence.status}
                </Badge>
              </div>
            </div>

            <div className="relative flex flex-col justify-between gap-4 p-4 sm:p-5 lg:p-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
                    Event room
                  </p>
                  <span className="hidden text-ink-muted/40 sm:inline" aria-hidden>
                    ·
                  </span>
                  <p className="text-xs text-ink-muted sm:text-sm">
                    {room.occurrence.starts_at_label}
                  </p>
                </div>
                <h1 className="font-display mt-1.5 text-xl leading-snug text-ink sm:text-2xl lg:text-[1.65rem]">
                  {room.themed_event.title}
                </h1>
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent-soft/60 px-2.5 py-1 text-xs font-medium text-ink">
                  <Users size={13} aria-hidden />
                  {room.participants.length}{" "}
                  {room.participants.length === 1 ? "person" : "people"} here
                </p>
              </div>

              {room.occurrence.status !== "ended" ? (
                <div className="space-y-2.5">
                  <EventRemainingTime
                    startsAt={room.occurrence.starts_at}
                    endsAt={room.occurrence.ends_at}
                    status={room.occurrence.status}
                    variant="prominent"
                  />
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
                </div>
              ) : (
                <EventRemainingTime
                  startsAt={room.occurrence.starts_at}
                  endsAt={room.occurrence.ends_at}
                  status={room.occurrence.status}
                  variant="prominent"
                />
              )}
            </div>
          </div>

          {(notice || (error && room)) && (
            <div className="space-y-2 border-t border-accent-soft/50 px-4 py-3 sm:px-5">
              {notice && (
                <p className="rounded-lg bg-sky/15 px-3 py-2.5 text-sm text-ink" role="alert">
                  {notice}
                </p>
              )}
              {error && room && (
                <p className="rounded-lg bg-danger/10 px-3 py-2.5 text-sm text-danger">{error}</p>
              )}
            </div>
          )}
        </GlassPanel>

        {showVideo && (
          <div className="mt-4 sm:mt-6">
            <DailyCall roomUrl={videoUrl} token={videoToken} />
          </div>
        )}

        <section className="mt-6 sm:mt-8">
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <h2 className="font-display text-lg text-ink sm:text-xl">Find your match</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                Browse people in this room, then open a profile to send interest.
              </p>
            </div>
          </div>

          <ParticipantFilters
            participants={room.participants}
            state={filterState}
            onChange={setFilterState}
            resultCount={filteredParticipants.length}
          />

          <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:items-start lg:gap-5">
            <div className="min-w-0">
              {filteredParticipants.length > 0 ? (
                <ul className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                  {filteredParticipants.map((p) => {
                    const isSelected = selectedId === p.id;
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(p.id)}
                          aria-pressed={isSelected}
                          className={cn(
                            "w-full rounded-2xl border text-left transition-all duration-200",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                            isSelected
                              ? "border-accent/50 bg-accent-soft/25 shadow-[var(--shadow-soft)]"
                              : "border-accent-soft/50 bg-surface/70 hover:border-accent/35 hover:bg-surface",
                          )}
                        >
                          <div className="flex items-center gap-3 p-3 sm:p-3.5">
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-accent-soft sm:h-14 sm:w-14">
                              {p.avatar_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={p.avatar_url}
                                  alt=""
                                  className="absolute inset-0 h-full w-full object-cover"
                                  loading="lazy"
                                  decoding="async"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center font-display text-xl text-accent">
                                  {p.first_name[0]}
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-display text-base text-ink">
                                {p.first_name}
                                {p.age ? (
                                  <span className="text-sm font-normal text-ink-muted">
                                    , {p.age}
                                  </span>
                                ) : null}
                              </p>
                              {p.headline && (
                                <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                                  {p.headline}
                                </p>
                              )}
                              {(p.education?.religion ||
                                p.appearance?.body_type ||
                                p.ethnicity_slug) && (
                                <p className="mt-1 line-clamp-1 text-[11px] text-ink-muted">
                                  {[
                                    p.education?.religion
                                      ? labelForTraitValue(
                                          RELIGION_OPTIONS,
                                          p.education.religion,
                                        )
                                      : null,
                                    p.appearance?.body_type
                                      ? labelForTraitValue(
                                          BODY_TYPE_OPTIONS,
                                          p.appearance.body_type,
                                        )
                                      : null,
                                    p.ethnicity_slug
                                      ? ethnicityLabel(p.ethnicity_slug)
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              )}
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {p.mutual && (
                                  <span className="rounded-full bg-sage/25 px-2 py-0.5 text-[10px] font-medium text-sage">
                                    Mutual
                                  </span>
                                )}
                                {p.interested_in_you && !p.mutual && (
                                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] text-ink">
                                    Interested in you
                                  </span>
                                )}
                                {p.you_interested && !p.mutual && (
                                  <span className="rounded-full bg-muted-fill px-2 py-0.5 text-[10px] text-ink-muted">
                                    Interest sent
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : room.participants.length > 0 ? (
                <GlassPanel className="p-8 text-center">
                  <p className="font-display text-lg text-ink">No matches for these filters</p>
                  <p className="mt-2 text-sm text-ink-muted">
                    Clear filters or broaden your search to see more people.
                  </p>
                </GlassPanel>
              ) : (
                <GlassPanel className="p-8 text-center">
                  <p className="font-display text-lg text-ink">You&apos;re first in the room</p>
                  <p className="mt-2 text-sm text-ink-muted">
                    Others will appear here as they join. Hang tight until the event starts.
                  </p>
                </GlassPanel>
              )}
            </div>

            <aside className="hidden self-start lg:sticky lg:top-24 lg:block">
              {selected ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <p className="text-sm font-medium text-ink">
                      {selected.first_name}&apos;s profile
                    </p>
                    <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>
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
                    <p className="px-1 text-xs text-ink-muted">
                      Interest already sent. If it becomes mutual, you&apos;ll see it here.
                    </p>
                  )}
                </div>
              ) : (
                <GlassPanel className="overflow-hidden p-0">
                  <div className="relative h-28 bg-surface-tint">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageSrc}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover opacity-70"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/40 to-transparent" />
                  </div>
                  <div className="space-y-3 px-5 pb-5 pt-1">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft/70 text-accent">
                      <Sparkles size={18} aria-hidden />
                    </span>
                    <div>
                      <p className="font-display text-lg text-ink">Open a profile</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                        Select someone on the left to watch their intro, see highlights, and
                        send interest.
                      </p>
                    </div>
                  </div>
                </GlassPanel>
              )}
            </aside>
          </div>
        </section>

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
                    Interest already sent. If it becomes mutual, you&apos;ll see it here.
                  </p>
                )}
              </div>
            )}
          </DrawerPanel>
        </div>

        <div className="h-20 md:h-6" />
      </div>
    </AppShell>
  );
}
