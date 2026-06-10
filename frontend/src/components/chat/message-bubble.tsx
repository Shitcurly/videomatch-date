"use client";

import { MeetLinkMessage } from "@/components/chat/meet-link-message";
import { cn } from "@/lib/utils";
import type { Message } from "@/lib/api";
import { isFailedMessage, isPendingMessage } from "@/lib/chat-message";

type MessageBubbleProps = {
  message: Message;
  showReceipt: boolean;
  onRetry?: () => void;
};

function deliveryLabel(m: Message): string | null {
  if (!m.is_mine) return null;
  if (isFailedMessage(m)) return null;
  if (isPendingMessage(m)) return "Sending…";
  if (m.read_at) return "Read";
  return "Sent";
}

export function MessageBubble({
  message: m,
  showReceipt,
  onRetry,
}: MessageBubbleProps) {
  const pending = isPendingMessage(m);
  const failed = isFailedMessage(m);

  const receipt =
    showReceipt && m.is_mine ? (
      <p className="mt-1 text-xs opacity-70">
        {failed ? (
          <button
            type="button"
            onClick={onRetry}
            className="text-danger underline hover:no-underline"
          >
            Failed · Tap to retry
          </button>
        ) : (
          deliveryLabel(m)
        )}
      </p>
    ) : null;

  const pendingStyle = pending ? "opacity-70" : "";
  const failedStyle = failed ? "ring-1 ring-danger/50" : "";

  if (m.type === "meet_link") {
    return <MeetLinkMessage message={m} />;
  }

  if (m.type === "image" && m.attachment) {
    return (
      <div
        className={cn(
          "max-w-[75%] overflow-hidden rounded-2xl border",
          m.is_mine ? "border-accent/40" : "border-accent-soft",
          pendingStyle,
          failedStyle,
        )}
      >
        <a href={m.attachment.url} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={m.attachment.url}
            alt={m.attachment.name ?? "Shared image"}
            className="max-h-80 w-full object-cover"
          />
        </a>
        {m.body && <p className="bg-surface px-3 py-2 text-sm text-ink">{m.body}</p>}
        <div className="bg-surface px-3 pb-1">{receipt}</div>
      </div>
    );
  }

  if (m.type === "voice" && m.attachment) {
    return (
      <div
        className={cn(
          "max-w-[80%] rounded-2xl border px-3 py-2",
          m.is_mine ? "border-accent/40 bg-accent/10" : "border-accent-soft bg-surface",
          pendingStyle,
          failedStyle,
        )}
      >
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio controls src={m.attachment.url} className="h-10 w-56 max-w-full" />
        {m.body && <p className="mt-1 text-sm text-ink">{m.body}</p>}
        {receipt}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "max-w-[min(85%,42rem)] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
        m.type === "system"
          ? "mx-auto bg-accent-soft/50 text-center text-ink-muted"
          : m.is_mine
            ? "bg-accent text-ink shadow-[var(--shadow-accent)]"
            : "border border-accent-soft bg-surface text-ink",
        m.type === "closure" && "bg-sage/20 italic",
        pendingStyle,
        failedStyle,
      )}
    >
      {m.body}
      {receipt}
    </div>
  );
}
