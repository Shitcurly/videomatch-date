"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Heart, Users, Video } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DailyCall } from "@/components/video/daily-call";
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

      <p className="mt-8 text-sm text-ink-muted flex items-center gap-2">
        <Users size={16} />
        {room.participants.length} participants in lobby
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {room.participants.map((p) => (
          <GlassPanel key={p.id} className="p-6">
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
              <div>
                <p className="font-display text-lg text-ink">{p.first_name}</p>
                {p.headline && <p className="text-xs text-ink-muted">{p.headline}</p>}
              </div>
            </div>
            {p.mutual && (
              <p className="mt-3 text-sm text-sage font-medium">Mutual interest</p>
            )}
            {p.interested_in_you && !p.you_interested && (
              <p className="mt-3 text-sm text-accent">Interested in you</p>
            )}
            <Button
              className={cn("mt-4 w-full gap-2", p.you_interested && "opacity-70")}
              variant={p.you_interested ? "secondary" : "primary"}
              size="sm"
              disabled={p.you_interested || room.occurrence.status === "ended"}
              onClick={() => expressInterest(p.id)}
            >
              <Heart size={16} />
              {p.you_interested ? "Interest sent" : "Open to moment"}
            </Button>
          </GlassPanel>
        ))}
      </div>

      {room.participants.length === 0 && (
        <GlassPanel className="mt-8 p-8 text-center text-ink-muted">
          You are the first here — others will appear as they join.
        </GlassPanel>
      )}
    </AppShell>
  );
}
