"use client";

import { GifMessage } from "@/components/chat/gif-message";
import { MeetLinkMessage } from "@/components/chat/meet-link-message";
import { MessageDeliveryTicks } from "@/components/chat/message-delivery-ticks";
import { RichMessageBody } from "@/components/chat/rich-message-body";
import { StickerMessage } from "@/components/chat/sticker-message";
import type { GifContent, StickerContent } from "@/lib/chat-content";
import { gifFromGiphyUrl, isSoloGiphyUrl } from "@/lib/parse-giphy-url";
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

  const hasMeta = !!receiptNode || !!m.edited_at;

  const metaContent = hasMeta ? (
    <>
      {m.edited_at && <span className="text-[10px]">Edited</span>}
      {receiptNode}
    </>
  ) : null;

  // For a flex row sibling (media captions, rich text) — sits below when it doesn't fit.
  const meta = metaContent ? (
    <span
      className={cn(
        "ml-auto inline-flex shrink-0 translate-y-0.5 items-center gap-1 self-end whitespace-nowrap align-bottom",
        m.is_mine ? "text-ink/60" : "text-ink-muted",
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
        "ml-1.5 inline-flex translate-y-0.5 items-center gap-1 whitespace-nowrap align-bottom text-[11px]",
        m.is_mine ? "text-ink/60" : "text-ink-muted",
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
          "relative max-w-[75%] overflow-hidden rounded-2xl border shadow-[var(--shadow-soft)]",
          m.is_mine ? "rounded-br-md border-accent/40" : "rounded-bl-md border-accent-soft",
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
          "relative max-w-[80%] rounded-2xl border px-3 py-2 shadow-[var(--shadow-soft)]",
          m.is_mine
            ? "rounded-br-md border-accent/40 bg-accent/10"
            : "rounded-bl-md border-accent-soft bg-surface",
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
          "relative w-max max-w-full min-w-0 rounded-2xl px-4 py-2.5 text-sm italic text-ink-muted",
          m.is_mine
            ? "rounded-br-md bg-accent/20"
            : "rounded-bl-md border border-accent-soft bg-surface/80",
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
        "relative w-max max-w-[85%] min-w-0 rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
        m.type === "system"
          ? "mx-auto bg-accent-soft/50 text-center text-ink-muted"
          : m.is_mine
            ? "rounded-br-md bg-accent text-ink shadow-[var(--shadow-accent)]"
            : "rounded-bl-md border border-accent-soft bg-surface text-ink shadow-[var(--shadow-soft)]",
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
