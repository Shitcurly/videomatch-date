"use client";

import { MessageDeliveryTicks } from "@/components/chat/message-delivery-ticks";
import type { ClientMessage } from "@/lib/chat-message";
import { isFailedMessage, isPendingMessage } from "@/lib/chat-message";
import { formatMessageTime } from "@/lib/chat-utils";
import type { Message } from "@/lib/api";

function threadReadContent(messages: (Message | ClientMessage)[]) {
  const lastMine = [...messages]
    .reverse()
    .find((m) => m.is_mine && m.type !== "system");

  if (!lastMine) return null;
  if (isFailedMessage(lastMine)) {
    return <span>Message failed to send</span>;
  }
  if (isPendingMessage(lastMine)) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <MessageDeliveryTicks pending size={12} />
        <span>Sending…</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <MessageDeliveryTicks read={!!lastMine.read_at} size={12} />
      {lastMine.read_at ? (
        <span>{formatMessageTime(lastMine.read_at)}</span>
      ) : null}
    </span>
  );
}

export function ThreadReadReceipt({
  messages,
  closed,
}: {
  messages: (Message | ClientMessage)[];
  closed: boolean;
}) {
  if (closed) return null;

  const content = threadReadContent(messages);
  if (!content) return null;

  return (
    <p className="flex items-center justify-center gap-1 px-4 pb-1 pt-2 text-[11px] text-ink-muted">
      {content}
    </p>
  );
}
