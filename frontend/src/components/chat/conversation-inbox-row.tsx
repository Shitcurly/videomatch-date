"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Pin, PinOff } from "lucide-react";
import type { Conversation } from "@/lib/api";
import { formatChatTime, matchSourceLabel } from "@/lib/chat-utils";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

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
  const [offsetX, setOffsetX] = useState(0);
  const touchStartX = useRef(0);
  const swiping = useRef(false);

  const previewPrefix =
    conversation.last_message?.user_id !== conversation.other_user.id ? "You: " : "";

  const previewText = typing
    ? "typing…"
    : `${previewPrefix}${conversation.last_message?.body ?? "Say hello"}`;

  const revealPin = offsetX < -48;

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
          "absolute inset-y-0 right-0 flex w-[88px] items-center justify-center",
          conversation.is_pinned ? "bg-ink-muted/20" : "bg-accent/20",
        )}
      >
        <button
          type="button"
          onClick={() => onTogglePin(conversation.id, !conversation.is_pinned)}
          className="flex h-11 w-11 items-center justify-center rounded-full text-ink"
          aria-label={conversation.is_pinned ? "Unpin conversation" : "Pin conversation"}
        >
          {conversation.is_pinned ? <PinOff size={18} /> : <Pin size={18} />}
        </button>
      </div>

      <div
        style={{ transform: `translateX(${offsetX}px)` }}
        className="relative transition-transform duration-150 ease-out"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <Link
          href={`/messages/${conversation.id}`}
          className={cn(
            "block bg-surface px-3 py-3 transition-colors",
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
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-display text-lg text-accent">
                    {conversation.other_user.first_name[0]}
                  </div>
                )}
              </div>
              {online && (
                <span
                  className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-sage"
                  aria-label="Online now"
                />
              )}
              {!online && conversation.unread_count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-surface bg-accent" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="truncate font-medium text-ink">
                  {conversation.is_pinned && (
                    <Pin size={12} className="mr-1 inline text-accent" aria-hidden />
                  )}
                  {conversation.other_user.first_name}
                  {online && (
                    <span className="ml-1.5 text-xs font-normal text-sage">· Online</span>
                  )}
                </p>
                <div className="flex shrink-0 items-center gap-1">
                  {conversation.last_message && !typing && (
                    <span className="text-xs text-ink-muted">
                      {formatChatTime(conversation.last_message.created_at)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onTogglePin(conversation.id, !conversation.is_pinned);
                    }}
                    className={cn(
                      "hidden h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-accent-soft/50 hover:text-ink lg:flex",
                      revealPin && "max-lg:flex",
                    )}
                    aria-label={conversation.is_pinned ? "Unpin" : "Pin"}
                  >
                    {conversation.is_pinned ? <PinOff size={14} /> : <Pin size={14} />}
                  </button>
                </div>
              </div>

              <p
                className={cn(
                  "mt-0.5 line-clamp-1 text-xs",
                  typing ? "text-accent" : "text-ink-muted",
                )}
              >
                {previewText}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {conversation.your_turn && !conversation.closed_at && (
                  <Badge className="bg-sky/25 px-2 py-0.5 text-[10px] text-ink">
                    Your turn
                  </Badge>
                )}
                {conversation.unread_count > 0 && (
                  <Badge className="bg-accent px-2 py-0.5 text-[10px] text-ink">
                    {conversation.unread_count} new
                  </Badge>
                )}
                <span className="text-[10px] text-ink-muted">
                  {matchSourceLabel(conversation.match_source)}
                </span>
              </div>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
