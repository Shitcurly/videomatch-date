"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DrawerPanel } from "@/components/chat/drawer-panel";
import { MeetLinkPanel } from "@/components/chat/meet-link-panel";
import { ProfilePeek } from "@/components/chat/profile-peek";
import { ThreadHeader } from "@/components/chat/thread-header";
import { MessageList } from "@/components/chat/message-list";
import { ThreadComposer } from "@/components/chat/thread-composer";
import { ThreadHeaderSkeleton, ThreadSkeleton } from "@/components/chat/chat-skeletons";
import { GlassPanel } from "@/components/ui/glass-panel";
import { api, ApiError, type ConversationDetail, type Message } from "@/lib/api";
import {
  createOptimisticMessage,
  mergeThreadMessages,
  syncThreadMessageRefs,
  type ClientMessage,
  isPendingMessage,
} from "@/lib/chat-message";
import { clearDraft, getDraft, setDraft } from "@/lib/chat-drafts";
import { debounce } from "@/lib/debounce";
import { useSession } from "@/providers/session-provider";
import { useMessagesInbox } from "@/providers/messages-context";
import {
  CHAT_MESSAGE_EVENT,
  dispatchChatMessage,
  messageFromBroadcast,
  messageToSentPayload,
  type MessageSentPayload,
} from "@/lib/chat-realtime";
import { ECHO_RECONNECTED_EVENT, isEchoEnabled } from "@/lib/echo";
import { useConversationChannel } from "@/hooks/use-conversation-channel";
import { useEchoConnection } from "@/hooks/use-echo-connection";
import { useChatRealtime } from "@/providers/chat-realtime-provider";
import { usePresence } from "@/providers/presence-provider";

type MessagesThreadProps = {
  conversationId: number;
  showBackOnMobile?: boolean;
};

export function MessagesThread({
  conversationId,
  showBackOnMobile = true,
}: MessagesThreadProps) {
  const { userId: currentUserId } = useSession();
  const { clearUnread } = useMessagesInbox();
  const [messages, setMessages] = useState<ClientMessage[]>([]);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [body, setBody] = useState("");
  const [starters, setStarters] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listScrollRef = useRef<HTMLDivElement>(null);
  const loadingOlderRef = useRef(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const seenMessageIdsRef = useRef(new Set<number>());
  const seenClientIdsRef = useRef(new Set<string>());
  const lastMessageIdRef = useRef(0);
  const pollInFlightRef = useRef(false);
  const pollBackoffUntilRef = useRef(0);
  const loadGenerationRef = useRef(0);
  const initialLoadDoneRef = useRef(false);
  const echoConnection = useEchoConnection();
  const wsConnected = echoConnection === "connected";
  const echoConfigured = isEchoEnabled();

  const debouncedSaveDraft = useMemo(
    () =>
      debounce((id: number, text: string) => {
        setDraft(id, text);
      }, 400),
    [],
  );

  const debouncedMarkRead = useMemo(
    () =>
      debounce(() => {
        if (Date.now() < pollBackoffUntilRef.current) return;
        api
          .markConversationRead(conversationId)
          .catch((e) => {
            if (e instanceof ApiError && e.status === 429) {
              pollBackoffUntilRef.current = Date.now() + 30_000;
            }
          });
        clearUnread(conversationId);
      }, 800),
    [conversationId, clearUnread],
  );

  const reconcileMessage = useCallback(
    (msg: Message) => {
      const isNew = !seenMessageIdsRef.current.has(msg.id);

      if (msg.client_message_id) {
        if (seenClientIdsRef.current.has(msg.client_message_id)) {
          if (seenMessageIdsRef.current.has(msg.id)) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === msg.id
                  ? { ...m, ...msg, delivery_status: "sent" as const }
                  : m,
              ),
            );
            return;
          }
        } else {
          seenClientIdsRef.current.add(msg.client_message_id);
        }
      }

      setMessages((prev) => {
        const clientId = msg.client_message_id;
        const pendingIdx =
          clientId != null
            ? prev.findIndex(
                (m) =>
                  isPendingMessage(m) &&
                  m.client_message_id === clientId,
              )
            : prev.findIndex(
                (m) =>
                  m.id < 0 &&
                  m.is_mine &&
                  msg.is_mine &&
                  m.body === msg.body &&
                  isPendingMessage(m),
              );

        if (pendingIdx >= 0) {
          const oldId = prev[pendingIdx].id;
          seenMessageIdsRef.current.delete(oldId);
          seenMessageIdsRef.current.add(msg.id);
          if (msg.id > lastMessageIdRef.current) {
            lastMessageIdRef.current = msg.id;
          }
          const next = [...prev];
          next[pendingIdx] = { ...msg, delivery_status: "sent" };
          return next;
        }

        if (seenMessageIdsRef.current.has(msg.id)) return prev;

        seenMessageIdsRef.current.add(msg.id);
        if (msg.id > lastMessageIdRef.current) {
          lastMessageIdRef.current = msg.id;
        }
        return [...prev, { ...msg, delivery_status: "sent" }];
      });

      if (!msg.is_mine && isNew) {
        debouncedMarkRead();
      }
    },
    [debouncedMarkRead],
  );

  const handleRead = useCallback(
    (readerId: number, readAt: string) => {
      if (readerId === currentUserId) return;
      setMessages((prev) =>
        prev.map((m) => (m.is_mine && !m.read_at ? { ...m, read_at: readAt } : m)),
      );
    },
    [currentUserId],
  );

  const handleMessageUpdated = useCallback(
    (payload: {
      id: number;
      body: string;
      edited_at: string | null;
      deleted_at: string | null;
    }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === payload.id
            ? {
                ...m,
                body: payload.body,
                edited_at: payload.edited_at,
                deleted_at: payload.deleted_at,
              }
            : m,
        ),
      );
    },
    [],
  );

  const handleReaction = useCallback(
    (messageId: number, reactions: Message["reactions"]) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const mine = new Set((m.reactions ?? []).filter((r) => r.reacted).map((r) => r.emoji));
          return {
            ...m,
            reactions: (reactions ?? []).map((r) => ({ ...r, reacted: mine.has(r.emoji) })),
          };
        }),
      );
    },
    [],
  );

  const { isUserOnline } = usePresence();
  const { otherTyping, notifyTyping } = useConversationChannel(
    conversationId,
    currentUserId,
    {
      onMessage: reconcileMessage,
      onRead: handleRead,
      onReaction: handleReaction,
      onUpdated: handleMessageUpdated,
    },
  );

  const otherOnline =
    detail?.other_user.id != null && isUserOnline(detail.other_user.id);

  const presenceLabel = otherTyping
    ? "typing…"
    : otherOnline
      ? "Online"
      : null;

  useChatRealtime(conversationId, reconcileMessage);

  useEffect(() => {
    const onChatMessage = (event: Event) => {
      const payload = (event as CustomEvent<MessageSentPayload>).detail;
      if (!payload || payload.conversation_id !== conversationId) return;
      reconcileMessage(messageFromBroadcast(payload, currentUserId));
    };

    window.addEventListener(CHAT_MESSAGE_EVENT, onChatMessage);
    return () => window.removeEventListener(CHAT_MESSAGE_EVENT, onChatMessage);
  }, [conversationId, currentUserId, reconcileMessage]);

  async function saveEdit(messageId: number, body: string) {
    if (messageId < 0) return;
    setSavingEdit(true);
    setError(null);
    try {
      const res = await api.updateMessage(conversationId, messageId, body);
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...res.data, delivery_status: "sent" } : m)),
      );
      setEditingMessageId(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save edit");
    } finally {
      setSavingEdit(false);
    }
  }

  async function removeMessage(message: Message) {
    if (message.id < 0) return;
    setError(null);
    try {
      const res = await api.deleteMessage(conversationId, message.id);
      setMessages((prev) =>
        prev.map((m) => (m.id === message.id ? { ...res.data, delivery_status: "sent" } : m)),
      );
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not delete message");
    }
  }

  async function toggleReaction(messageId: number, emoji: string) {
    if (messageId < 0) return;
    try {
      const res = await api.reactToMessage(conversationId, messageId, emoji);
      setMessages((prev) => prev.map((m) => (m.id === messageId ? res.data : m)));
    } catch {
      // Non-critical.
    }
  }

  const loadThreadInitial = useCallback(() => {
    const generation = ++loadGenerationRef.current;
    setLoadingMessages(true);
    api
      .getMessages(conversationId)
      .then((r) => {
        if (generation !== loadGenerationRef.current) return;

        setMessages((prev) => {
          const merged = mergeThreadMessages(r.data, prev);
          syncThreadMessageRefs(merged, {
            seenMessageIds: seenMessageIdsRef.current,
            seenClientIds: seenClientIdsRef.current,
            lastMessageId: lastMessageIdRef,
          });
          return merged;
        });
        setHasMoreOlder(r.meta?.has_more ?? false);
        initialLoadDoneRef.current = true;
      })
      .catch(() => setError("Could not load messages"))
      .finally(() => {
        if (generation === loadGenerationRef.current) {
          setLoadingMessages(false);
        }
      });

    setLoadingDetail(true);
    api
      .getConversation(conversationId)
      .then((r) => setDetail(r.data))
      .catch(() => setError("Could not load conversation"))
      .finally(() => setLoadingDetail(false));
  }, [conversationId]);

  const pollNewMessages = useCallback(() => {
    if (pollInFlightRef.current) return;
    if (Date.now() < pollBackoffUntilRef.current) return;

    if (!initialLoadDoneRef.current) return;

    const sinceId = lastMessageIdRef.current;
    if (!sinceId) return;

    pollInFlightRef.current = true;
    api
      .getMessages(conversationId, { sinceId, markRead: false })
      .then((r) => {
        if (r.data.length === 0) return;
        let hasNewInbound = false;
        for (const m of r.data) {
          const isNew = !seenMessageIdsRef.current.has(m.id);
          reconcileMessage(m);
          if (isNew && !m.is_mine) hasNewInbound = true;
        }
        if (hasNewInbound) debouncedMarkRead();
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 429) {
          pollBackoffUntilRef.current = Date.now() + 30_000;
        }
      })
      .finally(() => {
        pollInFlightRef.current = false;
      });
  }, [conversationId, reconcileMessage, debouncedMarkRead]);

  const loadOlderMessages = useCallback(async () => {
    const oldest = messages.find((m) => m.id > 0);
    if (!oldest || loadingOlder || !hasMoreOlder) return;

    loadingOlderRef.current = true;
    setLoadingOlder(true);
    const el = listScrollRef.current;
    const prevHeight = el?.scrollHeight ?? 0;

    try {
      const res = await api.getMessages(conversationId, {
        beforeId: oldest.id,
        markRead: false,
      });
      setHasMoreOlder(res.meta?.has_more ?? false);

      setMessages((prev) => {
        const ids = new Set(prev.map((m) => m.id));
        const prepend = res.data
          .filter((m) => !ids.has(m.id))
          .map((m) => ({ ...m, delivery_status: "sent" as const }));
        for (const m of prepend) {
          seenMessageIdsRef.current.add(m.id);
        }
        return [...prepend, ...prev];
      });

      requestAnimationFrame(() => {
        if (el) {
          el.scrollTop = el.scrollHeight - prevHeight;
        }
        loadingOlderRef.current = false;
      });
    } catch {
      loadingOlderRef.current = false;
    } finally {
      setLoadingOlder(false);
    }
  }, [conversationId, messages, loadingOlder, hasMoreOlder]);

  useEffect(() => {
    if (!conversationId) return;
    seenMessageIdsRef.current.clear();
    seenClientIdsRef.current.clear();
    lastMessageIdRef.current = 0;
    pollBackoffUntilRef.current = 0;
    pollInFlightRef.current = false;
    initialLoadDoneRef.current = false;
    loadGenerationRef.current += 1;
    setHasMoreOlder(false);
    setError(null);
    setSuggestions([]);
    setEditingMessageId(null);
    const savedDraft = getDraft(conversationId);
    setBody(savedDraft);
    loadThreadInitial();
    api.getStarters(conversationId).then((r) => setStarters(r.data)).catch(() => {});
    api
      .getSuggestions(conversationId)
      .then((r) => setSuggestions(r.data))
      .catch(() => {});

    api.markConversationRead(conversationId).catch(() => {});
    clearUnread(conversationId);
  }, [conversationId, loadThreadInitial, clearUnread]);

  useEffect(() => {
    debouncedSaveDraft(conversationId, body);
  }, [body, conversationId, debouncedSaveDraft]);

  useEffect(() => {
    const intervalMs = wsConnected ? 30_000 : echoConfigured ? 5_000 : 8_000;
    const interval = setInterval(pollNewMessages, intervalMs);
    return () => clearInterval(interval);
  }, [conversationId, wsConnected, echoConfigured, pollNewMessages]);

  useEffect(() => {
    function syncMissedMessages() {
      void pollNewMessages();
    }

    window.addEventListener(ECHO_RECONNECTED_EVENT, syncMissedMessages);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        syncMissedMessages();
      }
    });

    return () => {
      window.removeEventListener(ECHO_RECONNECTED_EVENT, syncMissedMessages);
    };
  }, [pollNewMessages]);

  useEffect(() => {
    if (loadingOlderRef.current) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(
    async (text: string, replyToId?: number) => {
      if (!text.trim() || detail?.closed_at || !currentUserId) return;

      const safeReply =
        replyingTo && !replyingTo.is_mine ? replyingTo : null;
      const replyContext = safeReply
        ? {
            id: safeReply.id,
            user_id: safeReply.user_id,
            type: safeReply.type,
            preview:
              safeReply.body ||
              (safeReply.type === "image" ? "📷 Photo" : "🎤 Voice message"),
          }
        : null;

      const optimistic = createOptimisticMessage(
        text,
        currentUserId,
        replyContext,
      );
      seenMessageIdsRef.current.add(optimistic.id);
      setMessages((prev) => [...prev, optimistic]);
      setBody("");
      const savedReply = safeReply;
      setReplyingTo(null);
      setError(null);

      try {
        const res = await api.sendMessage(conversationId, text, {
          replyToMessageId: safeReply?.id ?? replyToId,
          clientMessageId: optimistic.client_message_id ?? undefined,
        });
        reconcileMessage(res.data);
        dispatchChatMessage(messageToSentPayload(res.data, conversationId));
        clearDraft(conversationId);
      } catch (e) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === optimistic.id ? { ...m, delivery_status: "failed" } : m,
          ),
        );
        setBody(text);
        setReplyingTo(savedReply);
        setError(e instanceof ApiError ? e.message : "Send failed");
      }
    },
    [conversationId, currentUserId, detail?.closed_at, replyingTo, reconcileMessage],
  );

  async function send(text?: string) {
    const msg = text ?? body.trim();
    if (!msg) return;
    setSending(true);
    try {
      await sendMessage(
        msg,
        replyingTo && !replyingTo.is_mine ? replyingTo.id : undefined,
      );
    } finally {
      setSending(false);
    }
  }

  async function retryMessage(failed: ClientMessage) {
    if (!failed.body) return;
    setMessages((prev) => prev.filter((m) => m.id !== failed.id));
    seenMessageIdsRef.current.delete(failed.id);
    setSending(true);
    try {
      await sendMessage(failed.body, failed.reply_to?.id);
    } finally {
      setSending(false);
    }
  }

  async function uploadAttachment(file: File) {
    if (detail?.closed_at) return;
    if (file.size > 16 * 1024 * 1024) {
      setError("Attachments must be 16MB or smaller.");
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const res = await api.sendAttachment(conversationId, file, body.trim() || undefined);
      reconcileMessage(res.data);
      setBody("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send attachment");
    } finally {
      setUploading(false);
    }
  }

  async function closeKindly() {
    if (!confirm("Close this conversation with a kind message?")) return;
    try {
      await api.closeConversation(conversationId);
      window.location.href = "/messages";
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not close");
    }
  }

  const closed = !!detail?.closed_at;

  return (
    <div className="flex min-h-[70vh] min-w-0 flex-1 flex-col">
      <div className="flex min-w-0 flex-1 flex-col">
        {loadingDetail && !detail ? (
          <ThreadHeaderSkeleton />
        ) : (
          <ThreadHeader
            detail={detail}
            conversationId={conversationId}
            presenceLabel={presenceLabel}
            closed={closed}
            showBackOnMobile={showBackOnMobile}
            onOpenContext={() => setProfileOpen(true)}
            onVideoChat={() => setVideoOpen(true)}
            onCloseKindly={() => void closeKindly()}
            onBlocked={() => {
              window.location.href = "/messages";
            }}
          />
        )}

        <GlassPanel className="mt-4 flex min-h-0 flex-1 flex-col lg:max-h-[calc(100vh-14rem)]">
          {loadingMessages ? (
            <ThreadSkeleton />
          ) : (
            <MessageList
              messages={messages}
              closed={closed}
              otherTyping={otherTyping}
              loadingOlder={loadingOlder}
              hasMoreOlder={hasMoreOlder}
              bottomRef={bottomRef}
              scrollRef={listScrollRef}
              onReply={setReplyingTo}
              onToggleReaction={(id, emoji) => void toggleReaction(id, emoji)}
              onRetryMessage={(m) => void retryMessage(m as ClientMessage)}
              onLoadOlder={() => void loadOlderMessages()}
              editingMessageId={editingMessageId}
              savingEdit={savingEdit}
              onStartEdit={(m) => setEditingMessageId(m.id)}
              onSaveEdit={(id, body) => void saveEdit(id, body)}
              onCancelEdit={() => setEditingMessageId(null)}
              onDeleteMessage={(m) => void removeMessage(m)}
            />
          )}

          {closed ? (
            <p className="border-t border-accent-soft px-4 py-4 text-center text-sm text-ink-muted">
              This conversation has been closed.
            </p>
          ) : (
            <ThreadComposer
              body={body}
              onBodyChange={setBody}
              onTyping={notifyTyping}
              onSend={() => void send()}
              onSendStarter={(s) => void send(s)}
              onUpload={(file) => void uploadAttachment(file)}
              onVideoChat={() => setVideoOpen(true)}
              replyingTo={replyingTo}
              onCancelReply={() => setReplyingTo(null)}
              otherUserName={detail?.other_user.first_name}
              starters={starters}
              suggestions={suggestions}
              messageCount={messages.length}
              sending={sending}
              uploading={uploading}
              error={error}
            />
          )}
        </GlassPanel>
      </div>

      {detail && (
        <>
          <DrawerPanel
            open={profileOpen}
            title={`${detail.other_user.first_name}'s profile`}
            onClose={() => setProfileOpen(false)}
          >
            <ProfilePeek detail={detail} conversationId={conversationId} />
          </DrawerPanel>

          <DrawerPanel
            open={videoOpen}
            title="Video chat"
            onClose={() => setVideoOpen(false)}
          >
            <MeetLinkPanel
              conversationId={conversationId}
              disabled={closed}
              onShared={() => {
                void loadThreadInitial();
                setVideoOpen(false);
              }}
            />
          </DrawerPanel>
        </>
      )}
    </div>
  );
}
