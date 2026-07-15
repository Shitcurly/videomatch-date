"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JumpToLatest } from "@/components/chat/jump-to-latest";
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

const NEAR_BOTTOM_PX = 120;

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
  /** When true, force scroll to bottom (e.g. after sending). */
  stickToBottomToken?: number;
  onNearBottomChange?: (nearBottom: boolean) => void;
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
  stickToBottomToken = 0,
  onNearBottomChange,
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
  const [nearBottom, setNearBottom] = useState(true);
  const [unreadBelow, setUnreadBelow] = useState(0);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef(false);
  const prevMessageCountRef = useRef(messages.length);
  const nearBottomRef = useRef(true);
  const loadingOlderGuardRef = useRef(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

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
      if (isDesktop) return;
      setActiveMessageId((id) => (id === message.id ? null : message.id));
    },
    [closed, isDesktop],
  );

  const measureNearBottom = useCallback(() => {
    const el = containerRef.current;
    if (!el) return true;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    return distance < NEAR_BOTTOM_PX;
  }, [containerRef]);

  const scrollToLatest = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      const reduce =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bottomRef.current?.scrollIntoView({
        behavior: reduce ? "auto" : behavior,
      });
      setNearBottom(true);
      nearBottomRef.current = true;
      setUnreadBelow(0);
      onNearBottomChange?.(true);
    },
    [bottomRef, onNearBottomChange],
  );

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    setActiveMessageId(null);
    if (!el) return;

    if (!loadingOlderGuardRef.current && !loadingOlder && hasMoreOlder) {
      if (el.scrollTop < 80) {
        onLoadOlder();
      }
    }

    const nextNear = measureNearBottom();
    if (nextNear !== nearBottomRef.current) {
      nearBottomRef.current = nextNear;
      setNearBottom(nextNear);
      onNearBottomChange?.(nextNear);
      if (nextNear) setUnreadBelow(0);
    }
  }, [
    containerRef,
    loadingOlder,
    hasMoreOlder,
    onLoadOlder,
    measureNearBottom,
    onNearBottomChange,
  ]);

  useEffect(() => {
    loadingOlderGuardRef.current = loadingOlder;
  }, [loadingOlder]);

  // Stick to bottom only when already near bottom, or when parent forces it.
  useEffect(() => {
    if (stickToBottomToken > 0) {
      scrollToLatest("smooth");
      return;
    }

    const grew = messages.length > prevMessageCountRef.current;
    const delta = messages.length - prevMessageCountRef.current;
    prevMessageCountRef.current = messages.length;

    if (!grew || loadingOlderGuardRef.current) return;

    if (nearBottomRef.current) {
      scrollToLatest("smooth");
    } else {
      const inbound = messages
        .slice(-Math.max(delta, 0))
        .filter((m) => !m.is_mine).length;
      if (inbound > 0) {
        setUnreadBelow((n) => n + inbound);
      }
    }
  }, [messages, stickToBottomToken, scrollToLatest]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        onClick={() => setActiveMessageId(null)}
        className="scrollbar-none flex-1 space-y-4 overflow-y-auto p-4"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-atomic="false"
      >
        {loadingOlder && (
          <p className="text-center text-xs text-ink-muted" aria-live="polite">
            Loading earlier messages…
          </p>
        )}

        {messageGroups.map((group) => {
          return (
            <div key={group.label}>
              <div className="mb-4 flex items-center gap-3">
                <span className="h-px flex-1 bg-accent-soft/50" aria-hidden />
                <span className="rounded-full bg-accent-soft/40 px-3 py-1 text-[11px] font-medium text-ink-muted">
                  {group.label}
                </span>
                <span className="h-px flex-1 bg-accent-soft/50" aria-hidden />
              </div>
              <div className="space-y-1.5 sm:space-y-2">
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
                  const sender = m.is_mine
                    ? participants?.me
                    : participants?.other;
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
                        // `relative` here (not a nested wrapper) matters: this container
                        // is already sized to its content via the flex-col + items-end/
                        // items-start chain, so it's a safe anchor for the floating
                        // toolbar. Adding another nested flex wrapper to anchor to
                        // instead made Chromium mis-resolve the shrink-to-fit chain and
                        // crush bubbles down to a few px wide — don't reintroduce that.
                        "group relative flex flex-col",
                        m.is_mine ? "items-end" : "items-start",
                      )}
                    >
                      {showTime && (
                        <time
                          dateTime={m.created_at}
                          className={cn(
                            "mb-1 text-[11px] text-ink-muted",
                            "lg:opacity-0 lg:transition-opacity lg:duration-150 lg:group-hover:opacity-100",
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
                          if (!closed && !isDesktop) {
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
                      </div>

                      {editingMessageId !== m.id && (
                        <div
                          className={cn(
                            // pointer-events-none here (not just on the pill inside) matters:
                            // this box can float above the *previous* bubble too when messages
                            // are packed tight, and an invisible auto-pointer-events layer
                            // would silently swallow taps meant for that other message.
                            "pointer-events-none absolute -top-2 z-20 -translate-y-full opacity-0 transition-opacity duration-150 ease-out group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100",
                            m.is_mine ? "right-0" : "left-0",
                            activeMessageId === m.id &&
                              "pointer-events-auto opacity-100",
                          )}
                        >
                          <MessageActionBar
                            message={m}
                            closed={closed}
                            compact={!isDesktop}
                            onMore={() => {
                              setActiveMessageId(null);
                              setActionMessage(m);
                            }}
                            onReply={() => {
                              setActiveMessageId(null);
                              onReply(m);
                            }}
                            onReact={(emoji) => onToggleReaction(m.id, emoji)}
                            onEdit={() => onStartEdit?.(m)}
                            onDelete={() => onDeleteMessage?.(m)}
                          />
                        </div>
                      )}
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
          );
        })}

        {otherTyping && !closed && (
          <div className="flex items-end gap-2" aria-live="polite">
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

      <JumpToLatest
        visible={!nearBottom}
        unreadBelow={unreadBelow}
        onClick={() => scrollToLatest("smooth")}
      />
    </div>
  );
}
