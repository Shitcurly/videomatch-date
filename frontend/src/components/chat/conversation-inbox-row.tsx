"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { InboxRowPin } from "@/components/chat/inbox-row-pin";
import type { Conversation } from "@/lib/api";
import { prefetchThread } from "@/lib/chat-thread-cache";
import { formatChatTime } from "@/lib/chat-utils";
import { messagePreview } from "@/lib/message-preview";
import { cn } from "@/lib/utils";

type ConversationInboxRowProps = {
  conversation: Conversation;
  isActive: boolean;
  online: boolean;
  typing: boolean;
  onTogglePin: (conversationId: number, pinned: boolean) => void;
};

export function ConversationInboxRow({
  conversation,
  isActive,
  online,
  typing,
  onTogglePin,
}: ConversationInboxRowProps) {
  const router = useRouter();
  const [offsetX, setOffsetX] = useState(0);
  const touchStartX = useRef(0);
  const swiping = useRef(false);
  const prefetched = useRef(false);

  function warmThread() {
    if (prefetched.current) return;
    prefetched.current = true;
    router.prefetch(`/messages/${conversation.id}`);
    prefetchThread(conversation.id);
  }

  const previewPrefix =
    conversation.last_message?.user_id !== conversation.other_user.id ? "You: " : "";

  const showYourTurn =
    conversation.your_turn &&
    !conversation.closed_at &&
    conversation.unread_count === 0;

  const previewText = typing
    ? "typing…"
    : showYourTurn
      ? "Your turn"
      : conversation.last_message
        ? `${previewPrefix}${messagePreview(
            conversation.last_message.type,
            conversation.last_message.body,
          )}`
        : "Say hello";

  function handleTogglePin() {
    onTogglePin(conversation.id, !conversation.is_pinned);
    setOffsetX(0);
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    swiping.current = true;
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!swiping.current) return;
    const delta = e.touches[0].clientX - touchStartX.current;
    if (delta < 0) {
      setOffsetX(Math.max(delta, -88));
    } else if (offsetX < 0) {
      setOffsetX(Math.min(0, offsetX + delta));
    }
  }

  function handleTouchEnd() {
    swiping.current = false;
    setOffsetX(offsetX < -44 ? -88 : 0);
  }

  return (
    <div className="relative mb-1 overflow-hidden rounded-2xl">
      <div
        className={cn(
          "absolute inset-y-0 right-0 flex w-[88px] items-center justify-center lg:hidden",
          conversation.is_pinned ? "bg-ink-muted/20" : "bg-accent/20",
        )}
      >
        <InboxRowPin
          variant="swipe"
          pinned={!!conversation.is_pinned}
          onToggle={handleTogglePin}
        />
      </div>

      <div
        style={{ transform: `translateX(${offsetX}px)` }}
        className="relative bg-surface transition-transform duration-150 ease-out"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <Link
          href={`/messages/${conversation.id}`}
          onPointerEnter={warmThread}
          onFocus={warmThread}
          className={cn(
            "group/row block px-3 py-3 transition-colors",
            isActive ? "bg-accent-soft/70" : "hover:bg-accent-soft/35",
            conversation.closed_at && "opacity-75",
          )}
        >
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <div className="h-12 w-12 overflow-hidden rounded-full bg-accent-soft">
                {conversation.other_user.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={conversation.other_user.avatar_url}
                    alt={`${conversation.other_user.first_name}'s avatar`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-display text-lg text-accent">
                    {conversation.other_user.first_name[0]}
                  </div>
                )}
              </div>
              {(typing || online) && (
                <span
                  className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-surface bg-sage"
                  aria-label={typing ? "Typing" : "Online now"}
                />
              )}
              {!typing && conversation.unread_count > 0 && (
                <span
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-medium text-ink"
                  aria-label={`${conversation.unread_count} unread`}
                >
                  {conversation.unread_count > 9 ? "9+" : conversation.unread_count}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={cn(
                    "min-w-0 truncate text-ink",
                    conversation.unread_count > 0 ? "font-semibold" : "font-medium",
                  )}
                >
                  {conversation.other_user.first_name}
                </p>
                <div className="flex shrink-0 items-center gap-1.5">
                  {conversation.last_message && !typing && (
                    <span className="text-xs tabular-nums text-ink-muted">
                      {formatChatTime(conversation.last_message.created_at)}
                    </span>
                  )}
                  <InboxRowPin
                    variant="inline"
                    pinned={!!conversation.is_pinned}
                    onToggle={handleTogglePin}
                  />
                </div>
              </div>

              <p
                className={cn(
                  "mt-0.5 line-clamp-1 text-xs",
                  typing || showYourTurn
                    ? "text-accent"
                    : conversation.unread_count > 0
                      ? "font-medium text-ink"
                      : "text-ink-muted",
                )}
              >
                {previewText}
              </p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
