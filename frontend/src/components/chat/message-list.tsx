"use client";

import { useCallback, useRef, useState } from "react";
import { MessageActionBar } from "@/components/chat/message-action-bar";
import { MessageActionSheet } from "@/components/chat/message-action-sheet";
import { MessageBubble } from "@/components/chat/message-bubble";
import { MessageEditForm } from "@/components/chat/message-edit-form";
import { MessageReactions } from "@/components/chat/message-reactions";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  formatMessageTime,
  groupMessagesByDay,
  shouldShowMessageAvatar,
  shouldShowMessageTimestamp,
} from "@/lib/chat-utils";
import type { Message } from "@/lib/api";
import { cn } from "@/lib/utils";

export type MessageListParticipants = {
  me: {
    first_name: string | null;
    avatar_url: string | null;
  };
  other: {
    first_name: string;
    avatar_url: string | null;
  };
};

type MessageListProps = {
  messages: Message[];
  closed: boolean;
  otherTyping: boolean;
  loadingOlder: boolean;
  hasMoreOlder: boolean;
  participants?: MessageListParticipants | null;
  bottomRef: React.RefObject<HTMLDivElement | null>;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
  onReply: (message: Message) => void;
  onToggleReaction: (messageId: number, emoji: string) => void;
  onRetryMessage: (message: Message) => void;
  onLoadOlder: () => void;
  editingMessageId?: number | null;
  savingEdit?: boolean;
  onStartEdit?: (message: Message) => void;
  onSaveEdit?: (messageId: number, body: string) => void;
  onCancelEdit?: () => void;
  onDeleteMessage?: (message: Message) => void;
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
  editingMessageId,
  savingEdit,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDeleteMessage,
  participants,
}: MessageListProps) {
  const internalScrollRef = useRef<HTMLDivElement>(null);
  const containerRef = scrollRef ?? internalScrollRef;
  const messageGroups = groupMessagesByDay(messages);
  const [actionMessage, setActionMessage] = useState<Message | null>(null);
  const [activeMessageId, setActiveMessageId] = useState<number | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef(false);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = null;
  }, []);

  const startLongPress = useCallback(
    (message: Message) => {
      clearLongPress();
      longPressFiredRef.current = false;
      longPressTimerRef.current = setTimeout(() => {
        longPressFiredRef.current = true;
        setActiveMessageId(null);
        setActionMessage(message);
      }, 450);
    },
    [clearLongPress],
  );

  const toggleMessageActions = useCallback(
    (message: Message) => {
      if (closed || message.deleted_at) return;
      if (longPressFiredRef.current) {
        longPressFiredRef.current = false;
        return;
      }
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(min-width: 1024px)").matches
      ) {
        return;
      }
      setActiveMessageId((id) => (id === message.id ? null : message.id));
    },
    [closed],
  );

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    setActiveMessageId(null);
    if (!el || loadingOlder || !hasMoreOlder) return;
    if (el.scrollTop < 80) {
      onLoadOlder();
    }
  }, [loadingOlder, hasMoreOlder, onLoadOlder]);

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      onClick={() => setActiveMessageId(null)}
      className="scrollbar-none flex-1 space-y-4 overflow-y-auto p-4"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
    >
      {loadingOlder && (
        <p className="text-center text-xs text-ink-muted">Loading earlier messages…</p>
      )}

      {messageGroups.map((group) => (
        <div key={group.label}>
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-accent-soft/50" aria-hidden />
            <span className="rounded-full bg-accent-soft/40 px-3 py-1 text-[11px] font-medium text-ink-muted">
              {group.label}
            </span>
            <span className="h-px flex-1 bg-accent-soft/50" aria-hidden />
          </div>
          <div className="space-y-2 sm:space-y-3">
            {group.messages.map((m, index) => {
              const previous = index > 0 ? group.messages[index - 1] : null;
              const previousForAvatar =
                previous?.type === "system"
                  ? group.messages
                      .slice(0, index)
                      .reverse()
                      .find((msg) => msg.type !== "system") ?? null
                  : previous;
              const showTime = shouldShowMessageTimestamp(m, previous);
              const showAvatar =
                !!participants &&
                shouldShowMessageAvatar(m, previousForAvatar);
              const sender = m.is_mine ? participants?.me : participants?.other;
              const senderName = m.is_mine
                ? participants?.me.first_name?.trim() || "You"
                : participants?.other.first_name ?? "Them";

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
                        "mb-1 hidden text-xs text-ink-muted lg:block lg:opacity-0 lg:group-hover:opacity-100",
                        m.is_mine ? "mr-1" : "ml-1",
                      )}
                    >
                      {formatMessageTime(m.created_at)}
                    </time>
                  )}

                  <div
                    className={cn(
                      "flex max-w-[min(92%,44rem)] items-end gap-2",
                      m.is_mine ? "flex-row-reverse" : "flex-row",
                    )}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMessageActions(m);
                    }}
                    onTouchStart={() => !closed && startLongPress(m)}
                    onTouchEnd={clearLongPress}
                    onTouchMove={clearLongPress}
                    onContextMenu={(e) => {
                      if (
                        !closed &&
                        window.matchMedia("(max-width: 1023px)").matches
                      ) {
                        e.preventDefault();
                        setActiveMessageId(null);
                        setActionMessage(m);
                      }
                    }}
                  >
                    {participants ? (
                      showAvatar ? (
                        <UserAvatar
                          src={sender?.avatar_url}
                          name={senderName}
                          size="sm"
                          className="self-end"
                        />
                      ) : (
                        <div className="h-8 w-8 shrink-0" aria-hidden />
                      )
                    ) : null}

                    <div className="relative min-w-0 max-w-full">
                      {editingMessageId === m.id ? (
                        <MessageEditForm
                          initialBody={m.body}
                          saving={savingEdit}
                          onSave={(body) => onSaveEdit?.(m.id, body)}
                          onCancel={() => onCancelEdit?.()}
                        />
                      ) : (
                        <MessageBubble
                          message={m}
                          showReceipt
                          onRetry={() => onRetryMessage(m)}
                        />
                      )}
                      {editingMessageId !== m.id && (
                        <div
                          className={cn(
                            "absolute top-1/2 z-10 -translate-y-1/2",
                            m.is_mine ? "right-full mr-1" : "left-full ml-1",
                          )}
                        >
                          <MessageActionBar
                            message={m}
                            closed={closed}
                            onReply={() => {
                              setActiveMessageId(null);
                              onReply(m);
                            }}
                            onReact={(emoji) => onToggleReaction(m.id, emoji)}
                            onEdit={() => onStartEdit?.(m)}
                            onDelete={() => onDeleteMessage?.(m)}
                            className={cn(
                              "pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100",
                              activeMessageId === m.id &&
                                "pointer-events-auto opacity-100",
                            )}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  {!m.deleted_at && (m.reactions?.length ?? 0) > 0 && (
                    <MessageReactions
                      reactions={m.reactions ?? []}
                      onToggle={(emoji) => onToggleReaction(m.id, emoji)}
                      align={m.is_mine ? "end" : "start"}
                      interactive={!closed}
                      className={cn(
                        participants && (m.is_mine ? "mr-10" : "ml-10"),
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {otherTyping && !closed && (
        <div className="flex items-end gap-2">
          {participants ? (
            <UserAvatar
              src={participants.other.avatar_url}
              name={participants.other.first_name}
              size="sm"
            />
          ) : null}
          <div
            className="flex max-w-[60%] items-center gap-1 rounded-2xl rounded-bl-md border border-accent-soft bg-surface px-4 py-3 shadow-[var(--shadow-soft)]"
            aria-label="Typing"
          >
          <span className="h-1.5 w-1.5 motion-reduce:animate-none animate-bounce rounded-full bg-ink-muted [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 motion-reduce:animate-none animate-bounce rounded-full bg-ink-muted [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 motion-reduce:animate-none animate-bounce rounded-full bg-ink-muted" />
          </div>
        </div>
      )}
      <div ref={bottomRef} />

      {actionMessage && (
        <MessageActionSheet
          message={actionMessage}
          onClose={() => setActionMessage(null)}
          onReply={() => onReply(actionMessage)}
          onReact={(emoji) => onToggleReaction(actionMessage.id, emoji)}
          onEdit={() => onStartEdit?.(actionMessage)}
          onDelete={() => onDeleteMessage?.(actionMessage)}
        />
      )}
    </div>
  );
}
