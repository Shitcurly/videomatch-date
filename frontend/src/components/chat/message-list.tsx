"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JumpToLatest } from "@/components/chat/jump-to-latest";
import { FloatingMessageActionBar } from "@/components/chat/message-action-bar";
import { MessageActionSheet } from "@/components/chat/message-action-sheet";
import { MessageBubble } from "@/components/chat/message-bubble";
import { MessageEditForm } from "@/components/chat/message-edit-form";
import { MessageReactions } from "@/components/chat/message-reactions";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  formatMessageTime,
  groupMessagesByDay,
  minutesBetweenMessages,
} from "@/lib/chat-utils";
import type { Message } from "@/lib/api";
import { mediaUrl } from "@/lib/media-url";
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
  const [hoveredMessageId, setHoveredMessageId] = useState<number | null>(null);
  // Anchors for the floating action bar (message-action-bar.tsx measures these
  // directly rather than through React refs, since they're keyed per message
  // in a list rather than one-per-component).
  const rowElsRef = useRef(new Map<number, HTMLDivElement>());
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
        className="scrollbar-none flex-1 space-y-5 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5"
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
              <div className="mb-5 flex items-center justify-center">
                <span className="rounded-full border border-accent-soft/50 bg-surface/70 px-3 py-1 text-[11px] font-medium text-ink-muted shadow-[var(--shadow-soft)] backdrop-blur-sm">
                  {group.label}
                </span>
              </div>
              <div>
                {group.messages.map((m, index) => {
                  const previous = index > 0 ? group.messages[index - 1] : null;
                  const next =
                    index < group.messages.length - 1
                      ? group.messages[index + 1]
                      : null;
                  const joinsPrevious =
                    !!previous &&
                    previous.type !== "system" &&
                    m.type !== "system" &&
                    previous.user_id === m.user_id &&
                    minutesBetweenMessages(m.created_at, previous.created_at) <= 5;
                  const joinsNext =
                    !!next &&
                    next.type !== "system" &&
                    m.type !== "system" &&
                    next.user_id === m.user_id &&
                    minutesBetweenMessages(next.created_at, m.created_at) <= 5;
                  const clusterPosition = joinsPrevious
                    ? joinsNext
                      ? "middle"
                      : "end"
                    : joinsNext
                      ? "start"
                      : "single";
                  const showAvatar = !!participants && !joinsNext;
                  const sender = m.is_mine
                    ? participants?.me
                    : participants?.other;
                  const senderName = m.is_mine
                    ? participants?.me.first_name?.trim() || "You"
                    : participants?.other.first_name ?? "Them";

                  if (m.type === "system") {
                    return (
                      <div key={m.id} className="my-4 flex flex-col items-center">
                        <MessageBubble message={m} showReceipt={false} />
                      </div>
                    );
                  }

                  return (
                    <div
                      key={m.id}
                      className={cn(
                        // `group` here only drives the timestamp label's fade-in on hover
                        // (below). The floating action bar is positioned by JS measurement
                        // instead of CSS group-hover — see FloatingMessageActionBar — because
                        // this container stretches to the full list width (a block child of a
                        // non-flex parent; items-end/items-start only align content within
                        // that width, they don't shrink it), so any CSS anchor here — or on
                        // the inner row, which does shrink-wrap but has no reliable margin
                        // beside it once a bubble runs wide — eventually clips off-screen.
                        "group flex flex-col",
                        m.is_mine ? "items-end" : "items-start",
                        index > 0 && (joinsPrevious ? "mt-1" : "mt-3.5"),
                      )}
                    >
                      <div
                        ref={(el) => {
                          if (el) rowElsRef.current.set(m.id, el);
                          else rowElsRef.current.delete(m.id);
                        }}
                        className={cn(
                          "flex max-w-[82%] items-end gap-2 sm:max-w-[75%] lg:max-w-[68%]",
                          m.is_mine ? "flex-row-reverse" : "flex-row",
                        )}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMessageActions(m);
                        }}
                        onMouseEnter={() => isDesktop && setHoveredMessageId(m.id)}
                        onMouseLeave={() =>
                          isDesktop &&
                          setHoveredMessageId((id) => (id === m.id ? null : id))
                        }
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
                              src={mediaUrl(sender?.avatar_url)}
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
                            messageType={m.type}
                            saving={savingEdit}
                            onSave={(body) => onSaveEdit?.(m.id, body)}
                            onCancel={() => onCancelEdit?.()}
                          />
                        ) : (
                          <MessageBubble
                            message={m}
                            showReceipt
                            onRetry={() => onRetryMessage(m)}
                            timestamp={formatMessageTime(m.created_at)}
                            clusterPosition={clusterPosition}
                          />
                        )}

                        {editingMessageId !== m.id && (
                          <FloatingMessageActionBar
                            getAnchor={() => rowElsRef.current.get(m.id) ?? null}
                            visible={
                              hoveredMessageId === m.id ||
                              activeMessageId === m.id
                            }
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
                        )}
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
          );
        })}

        {otherTyping && !closed && (
          <div className="flex items-end gap-2" aria-live="polite">
            {participants ? (
              <UserAvatar
                src={mediaUrl(participants.other.avatar_url)}
                name={participants.other.first_name}
                size="sm"
              />
            ) : null}
            <div
              className="flex max-w-[60%] items-center gap-1.5 rounded-[1.35rem] rounded-bl-md border border-accent-soft/70 bg-surface/92 px-4 py-3 shadow-[var(--shadow-soft)] backdrop-blur-sm"
              aria-label="Typing"
            >
              <span className="h-1.5 w-1.5 motion-reduce:animate-none animate-bounce rounded-full bg-accent [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 motion-reduce:animate-none animate-bounce rounded-full bg-accent [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 motion-reduce:animate-none animate-bounce rounded-full bg-accent" />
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
