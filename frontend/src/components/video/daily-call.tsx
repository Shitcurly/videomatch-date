"use client";

import { useEffect, useRef, useState } from "react";
import DailyIframe from "@daily-co/daily-js";
import type { DailyCall } from "@daily-co/daily-js";
import { GlassPanel } from "@/components/ui/glass-panel";
import { cn } from "@/lib/utils";

export function DailyCall({
  roomUrl,
  token,
  className,
  onLeave,
}: {
  roomUrl: string;
  token?: string | null;
  className?: string;
  onLeave?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callRef = useRef<DailyCall | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || !roomUrl) return;

    let frame: DailyCall | null = null;

    async function join() {
      try {
        frame = DailyIframe.createFrame(containerRef.current!, {
          showLeaveButton: true,
          iframeStyle: {
            width: "100%",
            height: "100%",
            border: "0",
            borderRadius: "16px",
          },
        });
        callRef.current = frame;
        frame.on("left-meeting", () => onLeave?.());
        await frame.join({ url: roomUrl, token: token ?? undefined });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not join video");
      }
    }

    join();

    return () => {
      frame?.destroy();
      callRef.current = null;
    };
  }, [roomUrl, token, onLeave]);

  if (error) {
    return (
      <GlassPanel className="p-6 text-sm text-danger">
        {error}
        <a href={roomUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block text-accent">
          Open video in new tab
        </a>
      </GlassPanel>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "aspect-video w-full min-h-[360px] overflow-hidden rounded-2xl bg-ink/5",
        className,
      )}
    />
  );
}
