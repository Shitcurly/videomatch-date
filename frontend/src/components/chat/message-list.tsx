"use client";

import { useCallback, useRef } from "react";
import { Reply } from "lucide-react";
import { MessageBubble } from "@/components/chat/message-bubble";
import { MessageReactions } from "@/components/chat/message-reactions";
import {
  formatMessageTime,
  groupMessagesByDay,
  shouldShowMessageTimestamp,
} from "@/lib/chat-utils";
import type { Message } from "@/lib/api";
import { cn } from "@/lib/utils";

type MessageListProps = {
  messages: Message[];
  closed: boolean;
  otherTyping: boolean;
  loadingOlder: boolean;
  hasMoreOlder: boolean;
  bottomRef: React.RefObject<HTMLDivElement | null>;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
  onReply: (message: Message) => void;
  onToggleReaction: (messageId: number, emoji: string) => void;
  onRetryMessage: (message: Message) => void;
  onLoadOlder: () => void;
};

export function MessageList({
  messages,
  closed,
  otherTyping,
  loadingOlder,
  hasMoreOlder,
  bottomRef,
  scrollRef,
  onReply,
  onToggleReaction,
  onRetryMessage,
  onLoadOlder,
}: MessageListProps) {
  const internalScrollRef = useRef<HTMLDivElement>(null);
  const containerRef = scrollRef ?? internalScrollRef;
  const messageGroups = groupMessagesByDay(messages);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el || loadingOlder || !hasMoreOlder) return;
    if (el.scrollTop < 80) {
      onLoadOlder();
    }
  }, [loadingOlder, hasMoreOlder, onLoadOlder]);

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 space-y-4 overflow-y-auto p-4"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
    >
      {hasMoreOlder && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onLoadOlder}
            disabled={loadingOlder}
            className="text-xs text-ink-muted hover:text-ink disabled:opacity-50"
          >
            {loadingOlder ? "Loading earlier messages…" : "Load earlier messages"}
          </button>
        </div>
      )}

      {messageGroups.map((group) => (
        <div key={group.label}>
          <p className="mb-3 text-center text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            {group.label}
          </p>
          <div className="space-y-3">
            {group.messages.map((m, index) => {
              const previous = index > 0 ? group.messages[index - 1] : null;
              const showTime = shouldShowMessageTimestamp(m, previous);

              if (m.type === "system") {
                return (
                  <div key={m.id} className="flex flex-col items-center">
                    <MessageBubble message={m} showReceipt={false} />
                  </div>
                );
              }

              return (
                <div
                  key={m.id}
                  className={cn(
                    "group flex flex-col",
                    m.is_mine ? "items-end" : "items-start",
                  )}
                >
                  {showTime && (
                    <time
                      dateTime={m.created_at}
                      className={cn(
                        "mb-1 text-xs text-ink-muted",
                        "max-lg:block lg:hidden lg:group-hover:block",
                        m.is_mine ? "mr-1" : "ml-1",
                      )}
                    >
                      {formatMessageTime(m.created_at)}
                    </time>
                  )}

                  {m.reply_to && (
                    <div
                      className={cn(
                        "mb-1 max-w-[80%] border-l-2 pl-2 text-xs text-ink-muted",
                        m.is_mine ? "border-accent" : "border-accent-soft",
                      )}
                    >
                      <span className="line-clamp-1">↩ {m.reply_to.preview}</span>
                    </div>
                  )}
                  <div
                    className={cn(
                      "flex items-center gap-1",
                      m.is_mine && "flex-row-reverse",
                    )}
                  >
                    <MessageBubble
                      message={m}
                      showReceipt={m.is_mine && m.type !== "system"}
                      onRetry={() => onRetryMessage(m)}
                    />
                    {!closed && (
                      <button
                        type="button"
                        onClick={() => onReply(m)}
                        aria-label="Reply"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-opacity hover:bg-accent-soft/40 hover:text-ink max-lg:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
                      >
                        <Reply size={14} />
                      </button>
                    )}
                  </div>
                  <MessageReactions
                    reactions={m.reactions ?? []}
                    onToggle={(emoji) => onToggleReaction(m.id, emoji)}
                    align={m.is_mine ? "end" : "start"}
                    interactive={!m.is_mine}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {otherTyping && !closed && (
        <div
          className="mr-auto flex max-w-[60%] items-center gap-1 rounded-2xl border border-accent-soft bg-surface px-4 py-3"
          aria-label="Typing"
        >
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted" />
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
