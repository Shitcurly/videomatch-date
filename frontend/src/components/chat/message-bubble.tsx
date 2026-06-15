"use client";

import { MeetLinkMessage } from "@/components/chat/meet-link-message";
import { MessageDeliveryTicks } from "@/components/chat/message-delivery-ticks";
import { cn } from "@/lib/utils";
import type { Message } from "@/lib/api";
import { isFailedMessage, isPendingMessage } from "@/lib/chat-message";
import { isMessageDeleted } from "@/lib/message-actions";

type MessageBubbleProps = {
  message: Message;
  showReceipt: boolean;
  onRetry?: () => void;
};

function ReplyQuote({ message }: { message: Message }) {
  if (!message.reply_to) return null;

  return (
    <div
      className={cn(
        "mb-2 max-w-full border-l-2 pl-2 text-xs leading-snug",
        message.is_mine
          ? "border-ink/30 text-ink/75"
          : "border-accent text-ink-muted",
      )}
    >
      <span className="line-clamp-2">↩ {message.reply_to.preview}</span>
    </div>
  );
}

export function MessageBubble({
  message: m,
  showReceipt,
  onRetry,
}: MessageBubbleProps) {
  const pending = isPendingMessage(m);
  const failed = isFailedMessage(m);
  const deleted = isMessageDeleted(m);

  const receipt =
    showReceipt && m.is_mine ? (
      <div className="mt-1 flex items-center justify-end gap-1">
        {failed ? (
          <button
            type="button"
            onClick={onRetry}
            className="text-xs text-danger underline hover:no-underline"
          >
            Failed · Tap to retry
          </button>
        ) : (
          <MessageDeliveryTicks
            pending={pending}
            read={!!m.read_at}
            failed={failed}
            size={12}
            className="shrink-0"
          />
        )}
      </div>
    ) : null;

  const pendingStyle = pending ? "opacity-70" : "";
  const failedStyle = failed ? "ring-1 ring-danger/50" : "";

  if (m.type === "meet_link") {
    return (
      <div className="max-w-sm">
        <ReplyQuote message={m} />
        <MeetLinkMessage message={m} />
        {receipt}
      </div>
    );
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
        {m.reply_to && (
          <div className="bg-surface px-3 pt-2">
            <ReplyQuote message={m} />
          </div>
        )}
        <a href={m.attachment.url} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={m.attachment.url}
            alt={m.attachment.name ?? "Shared image"}
            className="max-h-80 w-full object-cover"
          />
        </a>
        <div className="bg-surface px-3 py-2">
          {m.body && <p className="text-sm text-ink">{m.body}</p>}
          {receipt}
        </div>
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
        <ReplyQuote message={m} />
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio controls src={m.attachment.url} className="h-10 w-56 max-w-full" />
        {m.body && <p className="mt-1 text-sm text-ink">{m.body}</p>}
        {receipt}
      </div>
    );
  }

  if (deleted) {
    return (
      <div
        className={cn(
          "w-max max-w-full min-w-0 rounded-2xl px-4 py-2.5 text-sm italic text-ink-muted",
          m.is_mine ? "bg-accent/20" : "border border-accent-soft bg-surface/80",
        )}
      >
        Message deleted
      </div>
    );
  }

  return (
    <div
      className={cn(
        "w-max max-w-full min-w-0 rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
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
      <ReplyQuote message={m} />
      <p className="whitespace-pre-wrap break-words">{m.body}</p>
      {m.edited_at && (
        <span className="mt-1 block text-[10px] opacity-60">Edited</span>
      )}
      {receipt}
    </div>
  );
}
