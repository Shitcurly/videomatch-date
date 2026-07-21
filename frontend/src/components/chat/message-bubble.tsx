"use client";

import { GifMessage } from "@/components/chat/gif-message";
import { MeetLinkMessage } from "@/components/chat/meet-link-message";
import { MessageDeliveryTicks } from "@/components/chat/message-delivery-ticks";
import { RichMessageBody } from "@/components/chat/rich-message-body";
import { StickerMessage } from "@/components/chat/sticker-message";
import type { GifContent, StickerContent } from "@/lib/chat-content";
import { gifFromGiphyUrl, isSoloGiphyUrl } from "@/lib/parse-giphy-url";
import { plainMessagePreview } from "@/lib/message-preview";
import { cn } from "@/lib/utils";
import type { Message } from "@/lib/api";
import { isFailedMessage, isPendingMessage } from "@/lib/chat-message";
import { isMessageDeleted } from "@/lib/message-actions";

type MessageBubbleProps = {
  message: Message;
  showReceipt: boolean;
  onRetry?: () => void;
  timestamp?: string;
  clusterPosition?: "single" | "start" | "middle" | "end";
};

function bubbleCorners(
  mine: boolean,
  position: NonNullable<MessageBubbleProps["clusterPosition"]>,
): string {
  if (position === "single") {
    return mine
      ? "rounded-[1.35rem] rounded-br-md"
      : "rounded-[1.35rem] rounded-bl-md";
  }
  if (position === "start") {
    return mine
      ? "rounded-[1.35rem] rounded-br-lg"
      : "rounded-[1.35rem] rounded-bl-lg";
  }
  if (position === "middle") {
    return mine
      ? "rounded-[1.35rem] rounded-r-lg"
      : "rounded-[1.35rem] rounded-l-lg";
  }
  return mine
    ? "rounded-[1.35rem] rounded-tr-lg rounded-br-md"
    : "rounded-[1.35rem] rounded-tl-lg rounded-bl-md";
}

function ReplyQuote({ message }: { message: Message }) {
  if (!message.reply_to) return null;

  return (
    <div
      className={cn(
        "mb-2 max-w-full rounded-xl border-l-2 bg-black/5 px-3 py-2 text-xs leading-snug",
        message.is_mine
          ? "border-accent text-ink/75"
          : "border-accent/80 text-ink-muted",
      )}
    >
      <span className="line-clamp-2">
        ↩ {plainMessagePreview(message.reply_to.preview)}
      </span>
    </div>
  );
}

export function MessageBubble({
  message: m,
  showReceipt,
  onRetry,
  timestamp,
  clusterPosition = "single",
}: MessageBubbleProps) {
  const pending = isPendingMessage(m);
  const failed = isFailedMessage(m);
  const deleted = isMessageDeleted(m);

  const receiptNode =
    showReceipt && m.is_mine ? (
      failed ? (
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
      )
    ) : null;

  const hasMeta = !!timestamp || !!receiptNode || !!m.edited_at;

  const metaContent = hasMeta ? (
    <>
      {timestamp && <time dateTime={m.created_at}>{timestamp}</time>}
      {m.edited_at && <span className="text-[10px]">Edited</span>}
      {receiptNode}
    </>
  ) : null;

  // For a flex row sibling (media captions, rich text) — sits below when it doesn't fit.
  const meta = metaContent ? (
    <span
      className={cn(
        "ml-auto inline-flex shrink-0 translate-y-0.5 items-center gap-1 self-end whitespace-nowrap align-bottom text-[10px]",
        m.is_mine ? "text-ink/55" : "text-ink-muted/80",
      )}
    >
      {metaContent}
    </span>
  ) : null;

  // For inline placement inside a text run — flows with the last line of text
  // like WhatsApp/iMessage, only wrapping to its own line when there's truly no room.
  const metaInline = metaContent ? (
    <span
      className={cn(
        "ml-2 inline-flex translate-y-0.5 items-center gap-1 whitespace-nowrap align-bottom text-[10px]",
        m.is_mine ? "text-ink/55" : "text-ink-muted/80",
      )}
    >
      {metaContent}
    </span>
  ) : null;

  const pendingStyle = pending ? "opacity-70" : "";
  const failedStyle = failed ? "ring-1 ring-danger/50" : "";

  if (m.type === "meet_link") {
    return (
      <div className="relative w-[min(100%,20rem)] max-w-full">
        <ReplyQuote message={m} />
        <MeetLinkMessage message={m} className="w-full max-w-none" />
        {meta && <div className="mt-1 flex justify-end">{meta}</div>}
      </div>
    );
  }

  if (m.type === "gif" && m.payload) {
    const gif = m.payload as unknown as GifContent;
    return (
      <div className={cn("relative max-w-[280px]", pendingStyle, failedStyle)}>
        <ReplyQuote message={m} />
        <GifMessage gif={gif} />
        {meta && <div className="mt-1 flex justify-end">{meta}</div>}
      </div>
    );
  }

  if (m.type === "sticker" && m.payload) {
    const sticker = m.payload as unknown as StickerContent;
    return (
      <div className={cn("relative", pendingStyle, failedStyle)}>
        <ReplyQuote message={m} />
        <StickerMessage sticker={sticker} />
        {meta && <div className="mt-1 flex justify-end">{meta}</div>}
      </div>
    );
  }

  if (m.type === "image" && m.attachment) {
    return (
      <div
        className={cn(
          "relative max-w-full overflow-hidden border shadow-[var(--shadow-soft)]",
          bubbleCorners(m.is_mine, clusterPosition),
          m.is_mine ? "border-accent/35" : "border-accent-soft/70",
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
            loading="lazy"
            decoding="async"
            className="max-h-80 w-full object-cover"
          />
        </a>
        {(m.body || meta) && (
          <div className="bg-surface px-3 py-2">
            {m.body ? (
              <p className="min-w-0 whitespace-pre-wrap break-words text-sm text-ink">
                {m.body}
                {metaInline}
              </p>
            ) : (
              meta && <div className="flex justify-end">{meta}</div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (m.type === "voice" && m.attachment) {
    return (
      <div
        className={cn(
          "relative max-w-full border px-3.5 py-2.5 shadow-[var(--shadow-soft)]",
          bubbleCorners(m.is_mine, clusterPosition),
          m.is_mine
            ? "border-accent/35 bg-accent-soft/70"
            : "border-accent-soft/70 bg-surface/92",
          pendingStyle,
          failedStyle,
        )}
      >
        <ReplyQuote message={m} />
        <audio controls src={m.attachment.url} className="h-10 w-56 max-w-full" />
        {(m.body || meta) && (
          <div className="mt-1">
            {m.body ? (
              <p className="min-w-0 whitespace-pre-wrap break-words text-sm text-ink">
                {m.body}
                {metaInline}
              </p>
            ) : (
              meta && <div className="flex justify-end">{meta}</div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (deleted) {
    return (
      <div
        className={cn(
          "relative w-max max-w-full min-w-0 px-3.5 py-2 text-sm italic text-ink-muted",
          bubbleCorners(m.is_mine, clusterPosition),
          m.is_mine
            ? "border border-accent/25 bg-accent-soft/55"
            : "border border-accent-soft/70 bg-surface/80",
        )}
      >
        Message deleted
      </div>
    );
  }

  // Pasted Giphy share links (even if stored as plain text) render as GIFs.
  if (
    (m.type === "text" || m.type === "rich_text") &&
    m.body &&
    isSoloGiphyUrl(m.body)
  ) {
    const gif = gifFromGiphyUrl(m.body);
    if (gif) {
      return (
        <div className={cn("relative max-w-[280px]", pendingStyle, failedStyle)}>
          <ReplyQuote message={m} />
          <GifMessage gif={gif} />
          {meta && <div className="mt-1 flex justify-end">{meta}</div>}
        </div>
      );
    }
  }

  const isRich = m.type === "rich_text";

  return (
    <div
      className={cn(
        "relative w-max max-w-full min-w-0 px-3.5 py-2 text-[15px] leading-[1.45] sm:px-4 sm:py-2.5",
        m.type !== "system" && bubbleCorners(m.is_mine, clusterPosition),
        m.type === "system"
          ? "mx-auto rounded-full border border-accent-soft/50 bg-surface/65 px-3 py-1.5 text-center text-xs text-ink-muted backdrop-blur-sm"
          : m.is_mine
            ? "border border-accent/35 bg-accent-soft/70 text-ink shadow-[var(--shadow-soft)]"
            : "border border-accent-soft/70 bg-surface/92 text-ink shadow-[var(--shadow-soft)] backdrop-blur-sm",
        m.type === "closure" && "bg-sage/20 italic",
        pendingStyle,
        failedStyle,
      )}
    >
      <ReplyQuote message={m} />
      {isRich ? (
        <div className="flex flex-wrap items-end gap-x-1">
          <RichMessageBody html={m.body} className="min-w-0" />
          {meta}
        </div>
      ) : (
        <p className="min-w-0 whitespace-pre-wrap break-words">
          {m.body}
          {metaInline}
        </p>
      )}
    </div>
  );
}
