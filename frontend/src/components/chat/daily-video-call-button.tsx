"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Video, X } from "lucide-react";
import { api, ApiError, type MeetLink } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { DailyCall } from "@/components/video/daily-call";
import { cn } from "@/lib/utils";

type DailySession = {
  room_url: string;
  token: string;
};

export function DailyVideoCallButton({
  link,
  label = "Join video call",
  className,
  autoJoin = false,
}: {
  link: MeetLink;
  label?: string;
  className?: string;
  autoJoin?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<DailySession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoJoinStarted = useRef(false);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const join = useCallback(async () => {
    setBusy(true);
    setError(null);

    try {
      const response = await api.joinMeetLink(link.conversation_id, link.id);
      setSession(response.data);
      setOpen(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not join the video call.");
    } finally {
      setBusy(false);
    }
  }, [link.conversation_id, link.id]);

  useEffect(() => {
    if (!autoJoin || autoJoinStarted.current) return;
    autoJoinStarted.current = true;
    queueMicrotask(() => void join());
  }, [autoJoin, join]);

  const close = useCallback(() => {
    setOpen(false);
    setSession(null);
  }, []);

  return (
    <>
      <Button
        size="sm"
        className={cn("h-auto min-h-9 gap-2 whitespace-normal px-3 py-2", className)}
        disabled={busy || !link.is_active}
        onClick={() => void join()}
      >
        <Video size={14} className="shrink-0" />
        <span>{busy ? "Connecting…" : label}</span>
      </Button>

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}

      {open && session && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close video call"
            onClick={close}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Private video call"
            className="relative z-10 flex h-[min(90dvh,52rem)] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-canvas shadow-2xl"
          >
            <header className="flex items-center justify-between gap-3 border-b border-accent-soft px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <span className="flex size-9 items-center justify-center rounded-full bg-accent/15 text-accent">
                  <Video size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Private video call</p>
                  <p className="text-xs text-ink-muted">Only this match can join</p>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                className="flex size-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-accent-soft hover:text-ink"
                aria-label="Leave video call"
              >
                <X size={18} />
              </button>
            </header>
            <div className="min-h-0 flex-1 bg-black p-2 sm:p-3">
              <DailyCall
                roomUrl={session.room_url}
                token={session.token}
                className="h-full min-h-0 aspect-auto rounded-2xl"
                onLeave={close}
              />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
