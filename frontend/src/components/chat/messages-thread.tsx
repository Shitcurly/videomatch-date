"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConversationContextRail } from "@/components/chat/conversation-context-rail";
import { DrawerPanel } from "@/components/chat/drawer-panel";
import { MeetLinkPanel } from "@/components/chat/meet-link-panel";
import { ProfilePeek } from "@/components/chat/profile-peek";
import { ThreadHeader } from "@/components/chat/thread-header";
import type { BlockStatus } from "@/components/chat/thread-options-menu";
import { Button } from "@/components/ui/button";
import { MessageList } from "@/components/chat/message-list";
import { ThreadComposer } from "@/components/chat/thread-composer";
import { ThreadHeaderSkeleton, ThreadSkeleton } from "@/components/chat/chat-skeletons";
import { GlassPanel } from "@/components/ui/glass-panel";
import { api, ApiError, type Conversation, type ConversationDetail, type Message } from "@/lib/api";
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
import { useChatFocus } from "@/providers/chat-focus-provider";
import {
  CHAT_MESSAGE_EVENT,
  dispatchChatMessage,
  messageFromBroadcast,
  messageToSentPayload,
  replayBufferedMessages,
  type MessageSentPayload,
} from "@/lib/chat-realtime";
import { ECHO_RECONNECTED_EVENT, isEchoEnabled } from "@/lib/echo";
import { useConversationChannel } from "@/hooks/use-conversation-channel";
import { useEchoConnection } from "@/hooks/use-echo-connection";
import { useChatRealtime } from "@/providers/chat-realtime-provider";
import { usePresence } from "@/providers/presence-provider";
import { readThreadCache, writeThreadCache } from "@/lib/chat-thread-cache";
import { gifFromGiphyUrl, isSoloGiphyUrl } from "@/lib/parse-giphy-url";
import { messagePreview } from "@/lib/message-preview";
import { cn } from "@/lib/utils";

const INITIAL_THREAD_LIMIT = 35;

/** Instant header from inbox row while full conversation detail loads. */
function seedDetailFromInbox(conversation: Conversation): ConversationDetail {
  return {
    ...conversation,
    message_count: 0,
    other_user: {
      id: conversation.other_user.id,
      first_name: conversation.other_user.first_name,
      headline: conversation.other_user.headline,
      bio: null,
      avatar_url: conversation.other_user.avatar_url,
      completion_percent: 0,
      intro_reel: null,
      reasons: [],
    },
    conversation_health: { label: "", tone: "cool" },
  };
}

type MessagesThreadProps = {
  conversationId: number;
  showBackOnMobile?: boolean;
};

export function MessagesThread({
  conversationId,
  showBackOnMobile = true,
}: MessagesThreadProps) {
  const { userId: currentUserId, user } = useSession();
  const { conversations, clearUnread } = useMessagesInbox();
  const { focusMode, toggleFocusMode } = useChatFocus();
  const [messages, setMessages] = useState<ClientMessage[]>([]);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [contextRailOpen, setContextRailOpen] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [blockStatus, setBlockStatus] = useState<BlockStatus | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [stickToBottomToken, setStickToBottomToken] = useState(0);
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
  const pollNewMessagesRef = useRef<() => void>(() => {});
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

  const refreshBlockStatus = useCallback(async () => {
    const otherId = detail?.other_user.id;
    if (!otherId) {
      setBlockStatus(null);
      return;
    }

    try {
      const status = await api.getBlockStatus(otherId);
      setBlockStatus(status);
    } catch {
      setBlockStatus(null);
    }
  }, [detail?.other_user.id]);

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

        if (seenMessageIdsRef.current.has(msg.id)) {
          const exists = prev.some((m) => m.id === msg.id);
          if (exists) {
            return prev.map((m) =>
              m.id === msg.id
                ? { ...m, ...msg, delivery_status: "sent" as const }
                : m,
            );
          }
          // Seen in refs but missing from UI — re-insert.
        }

        seenMessageIdsRef.current.add(msg.id);
        if (msg.id > lastMessageIdRef.current) {
          lastMessageIdRef.current = msg.id;
        }
        return [...prev, { ...msg, delivery_status: "sent" }];
      });

      if (isNew && msg.id > 0) {
        if (!msg.is_mine) {
          debouncedMarkRead();
          setBlockStatus((prev) =>
            prev?.has_blocked_me ? { ...prev, has_blocked_me: false } : prev,
          );
        } else {
          setBlockStatus((prev) =>
            prev && (prev.has_blocked_me || prev.blocked_by_me)
              ? { ...prev, has_blocked_me: false, blocked_by_me: false }
              : prev,
          );
        }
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
    replayBufferedMessages(conversationId, reconcileMessage, currentUserId);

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

  const loadThreadInitial = useCallback((opts?: { hasCachedMessages?: boolean; hasSeedDetail?: boolean }) => {
    const generation = ++loadGenerationRef.current;
    const hasCachedMessages = opts?.hasCachedMessages ?? false;
    const hasSeedDetail = opts?.hasSeedDetail ?? false;

    // Only block the message list when we have nothing to show yet.
    if (!hasCachedMessages) {
      setLoadingMessages(true);
    }
    api
      .getMessages(conversationId, {
        markRead: false,
        limit: INITIAL_THREAD_LIMIT,
      })
      .then((r) => {
        if (generation !== loadGenerationRef.current) return;

        setMessages((prev) => {
          const merged = mergeThreadMessages(r.data, prev);
          syncThreadMessageRefs(merged, {
            seenMessageIds: seenMessageIdsRef.current,
            seenClientIds: seenClientIdsRef.current,
            lastMessageId: lastMessageIdRef,
          });
          writeThreadCache(conversationId, merged, r.meta?.has_more ?? false);
          return merged;
        });
        setHasMoreOlder(r.meta?.has_more ?? false);
        initialLoadDoneRef.current = true;

        replayBufferedMessages(conversationId, reconcileMessage, currentUserId);
      })
      .catch(() => setError("Could not load messages"))
      .finally(() => {
        if (generation === loadGenerationRef.current) {
          setLoadingMessages(false);
          void pollNewMessagesRef.current();
          window.setTimeout(() => {
            void refreshBlockStatus();
          }, 0);
        }
      });

    if (!hasSeedDetail) {
      setLoadingDetail(true);
    }
    api
      .getConversation(conversationId)
      .then((r) => {
        if (generation !== loadGenerationRef.current) return;
        setDetail(r.data);
      })
      .catch(() => {
        if (generation === loadGenerationRef.current) {
          setError("Could not load conversation");
        }
      })
      .finally(() => {
        if (generation === loadGenerationRef.current) {
          setLoadingDetail(false);
        }
      });
  }, [conversationId, currentUserId, reconcileMessage, refreshBlockStatus]);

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

  pollNewMessagesRef.current = pollNewMessages;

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
    setEditingMessageId(null);
    setProfileOpen(false);
    setVideoOpen(false);
    setContextRailOpen(false);
    setReplyingTo(null);
    setBlockStatus(null);
    const savedDraft = getDraft(conversationId);
    setBody(savedDraft);

    const inboxRow = conversations.find((c) => c.id === conversationId) ?? null;
    const seeded = inboxRow ? seedDetailFromInbox(inboxRow) : null;
    setDetail(seeded);
    setLoadingDetail(!seeded);

    const cached = readThreadCache(conversationId);
    if (cached) {
      const cachedMessages = cached.messages.map((m) => ({
        ...m,
        delivery_status: "sent" as const,
      }));
      setMessages(cachedMessages);
      syncThreadMessageRefs(cachedMessages, {
        seenMessageIds: seenMessageIdsRef.current,
        seenClientIds: seenClientIdsRef.current,
        lastMessageId: lastMessageIdRef,
      });
      setHasMoreOlder(cached.hasMoreOlder);
      initialLoadDoneRef.current = true;
      setLoadingMessages(false);
      replayBufferedMessages(conversationId, reconcileMessage, currentUserId);
    } else {
      setMessages([]);
      setLoadingMessages(true);
    }

    loadThreadInitial({
      hasCachedMessages: !!cached,
      hasSeedDetail: !!seeded,
    });

    api.markConversationRead(conversationId).catch(() => {});
    clearUnread(conversationId);
    // Intentionally omit `conversations` — seed once per conversation open from
    // the inbox snapshot available at switch time; live inbox updates shouldn't
    // remount the thread.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, loadThreadInitial, clearUnread, reconcileMessage, currentUserId]);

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
        void refreshBlockStatus();
      }
    });

    return () => {
      window.removeEventListener(ECHO_RECONNECTED_EVENT, syncMissedMessages);
    };
  }, [pollNewMessages, refreshBlockStatus]);

  const sendMessage = useCallback(
    async (
      text: string,
      replyToId?: number,
      opts?: {
        type?: "text" | "rich_text" | "gif";
        payload?: Record<string, unknown> | null;
      },
    ) => {
      if (detail?.closed_at || !currentUserId) return;
      const type = opts?.type ?? "text";
      if (type === "text" || type === "rich_text") {
        if (!text.trim()) return;
      }

      const safeReply = replyingTo;
      const replyContext = safeReply
        ? {
            id: safeReply.id,
            user_id: safeReply.user_id,
            type: safeReply.type,
            preview: messagePreview(safeReply.type, safeReply.body),
          }
        : null;

      const optimistic = createOptimisticMessage(
        text,
        currentUserId,
        replyContext,
        undefined,
        { type, payload: opts?.payload ?? null },
      );
      seenMessageIdsRef.current.add(optimistic.id);
      setMessages((prev) => [...prev, optimistic]);
      setStickToBottomToken((n) => n + 1);
      if (type === "text" || type === "rich_text") {
        setBody("");
      }
      const savedReply = safeReply;
      setReplyingTo(null);
      setError(null);

      try {
        const res = await api.sendMessage(conversationId, text, {
          replyToMessageId: safeReply?.id ?? replyToId,
          clientMessageId: optimistic.client_message_id ?? undefined,
          type,
          payload: opts?.payload ?? null,
        });
        reconcileMessage(res.data);
        dispatchChatMessage(messageToSentPayload(res.data, conversationId));
        void refreshBlockStatus();
        if (type === "text" || type === "rich_text") {
          clearDraft(conversationId);
        }
      } catch (e) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === optimistic.id ? { ...m, delivery_status: "failed" } : m,
          ),
        );
        if (type === "text" || type === "rich_text") {
          setBody(text);
          setReplyingTo(savedReply);
        }
        setError(e instanceof ApiError ? e.message : "Send failed");
      }
    },
    [conversationId, currentUserId, detail?.closed_at, replyingTo, reconcileMessage, refreshBlockStatus],
  );

  async function send(text?: string) {
    const msg = text ?? body.trim();
    if (!msg) return;
    setSending(true);
    try {
      const plain = msg.replace(/<[^>]+>/g, "").trim() || msg;
      const giphy = gifFromGiphyUrl(plain);
      if (giphy && isSoloGiphyUrl(plain)) {
        setBody("");
        clearDraft(conversationId);
        await sendMessage(giphy.title || "GIF", replyingTo?.id, {
          type: "gif",
          payload: giphy,
        });
        return;
      }
      const looksHtml = /<\/?[a-z][\s\S]*>/i.test(msg);
      if (looksHtml && msg !== plain) {
        await sendMessage(msg, replyingTo?.id, { type: "rich_text" });
      } else {
        await sendMessage(plain, replyingTo?.id, { type: "text" });
      }
    } finally {
      setSending(false);
    }
  }

  async function sendRich(html: string, plain: string) {
    setSending(true);
    try {
      const giphy = gifFromGiphyUrl(plain || html);
      if (giphy && isSoloGiphyUrl(plain || html)) {
        setBody("");
        clearDraft(conversationId);
        await sendMessage(giphy.title || "GIF", replyingTo?.id, {
          type: "gif",
          payload: giphy,
        });
        return;
      }
      await sendMessage(html, replyingTo?.id, { type: "rich_text" });
    } finally {
      setSending(false);
    }
  }

  async function sendGif(gif: {
    id: string;
    title: string;
    url: string;
    preview_url: string;
    width: number;
    height: number;
    provider: "giphy";
  }) {
    setSending(true);
    try {
      await sendMessage(gif.title || "GIF", replyingTo?.id, {
        type: "gif",
        payload: gif,
      });
    } finally {
      setSending(false);
    }
  }

  async function retryMessage(failed: ClientMessage) {
    if (
      failed.type !== "gif" &&
      !failed.body
    ) {
      return;
    }
    setMessages((prev) => prev.filter((m) => m.id !== failed.id));
    seenMessageIdsRef.current.delete(failed.id);
    setSending(true);
    try {
      await sendMessage(failed.body || "Message", failed.reply_to?.id, {
        type: (failed.type as "text" | "rich_text" | "gif") || "text",
        payload: failed.payload ?? null,
      });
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

  function openContext() {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1280px)").matches
    ) {
      setContextRailOpen((open) => !open);
      return;
    }
    setProfileOpen(true);
  }

  useEffect(() => {
    void refreshBlockStatus();
  }, [refreshBlockStatus]);

  async function handleUnblockFromBanner() {
    if (!detail?.other_user.id) return;
    try {
      await api.unblockUser(detail.other_user.id);
      setBlockStatus((prev) =>
        prev ? { ...prev, blocked_by_me: false } : { blocked_by_me: false, has_blocked_me: false },
      );
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not unblock user");
    }
  }

  return (
    <div
      className={cn(
        "flex h-full min-h-0 min-w-0 flex-1",
        contextRailOpen && !focusMode && "xl:gap-4",
      )}
    >
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {loadingDetail && !detail ? (
          <ThreadHeaderSkeleton />
        ) : (
          <ThreadHeader
            detail={detail}
            conversationId={conversationId}
            presenceLabel={presenceLabel}
            online={otherOnline}
            typing={otherTyping}
            closed={closed}
            showBackOnMobile={showBackOnMobile}
            focusMode={focusMode}
            onToggleFocusMode={toggleFocusMode}
            onOpenContext={openContext}
            onVideoChat={() => setVideoOpen(true)}
            onCloseKindly={() => void closeKindly()}
            blockStatus={blockStatus}
            onBlockStatusChange={setBlockStatus}
            onBlocked={() => {
              window.location.href = "/messages";
            }}
            onUnblocked={() => setBlockStatus((prev) =>
              prev ? { ...prev, blocked_by_me: false } : { blocked_by_me: false, has_blocked_me: false },
            )}
          />
        )}

        {blockStatus?.blocked_by_me && detail && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent-soft bg-surface px-4 py-3 text-sm">
            <p className="text-ink-muted">
              You blocked {detail.other_user.first_name}. Unblock to message again.
            </p>
            <Button size="sm" variant="secondary" onClick={() => void handleUnblockFromBanner()}>
              Unblock
            </Button>
          </div>
        )}

        {blockStatus?.has_blocked_me &&
          !blockStatus.blocked_by_me &&
          detail &&
          !messages.some((m) => m.id > 0) && (
          <div className="mb-3 rounded-2xl border border-accent-soft bg-surface px-4 py-3 text-sm text-ink-muted">
            {detail.other_user.first_name} has blocked you. You cannot send messages in this chat.
          </div>
        )}

        <GlassPanel className="relative mt-2 flex min-h-0 flex-1 flex-col overflow-hidden sm:mt-3">
          {loadingMessages && messages.length === 0 ? (
            <ThreadSkeleton />
          ) : (
            <>
              {loadingMessages && messages.length > 0 && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-accent-soft/30"
                  aria-hidden
                >
                  <div className="h-full w-1/3 animate-pulse bg-accent" />
                </div>
              )}
              {messages.length === 0 && (
                <div className="pointer-events-none absolute inset-x-0 top-16 z-0 flex flex-col items-center gap-2 px-6 text-center sm:top-20">
                  <p className="font-display text-lg text-ink">
                    Start the conversation
                  </p>
                  <p className="max-w-sm text-sm text-ink-muted">
                    Say hello to {detail?.other_user.first_name ?? "them"}. Keep it
                    light — a question about their intro goes a long way.
                  </p>
                </div>
              )}
              <MessageList
                key={conversationId}
                messages={messages}
                closed={closed}
                otherTyping={otherTyping}
                loadingOlder={loadingOlder}
                hasMoreOlder={hasMoreOlder}
                bottomRef={bottomRef}
                scrollRef={listScrollRef}
                stickToBottomToken={stickToBottomToken}
                participants={
                  detail
                    ? {
                        me: {
                          first_name:
                            detail.viewer?.first_name ?? user?.first_name ?? null,
                          avatar_url:
                            detail.viewer?.avatar_url ?? user?.avatar_url ?? null,
                        },
                        other: {
                          first_name: detail.other_user.first_name,
                          avatar_url: detail.other_user.avatar_url,
                        },
                      }
                    : null
                }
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
            </>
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
              onSendRich={(html, plain) => void sendRich(html, plain)}
              onSendGif={(gif) => void sendGif(gif)}
              onUpload={(file) => void uploadAttachment(file)}
              onVideoChat={() => setVideoOpen(true)}
              replyingTo={replyingTo}
              onCancelReply={() => setReplyingTo(null)}
              otherUserName={detail?.other_user.first_name}
              sending={sending}
              uploading={uploading}
              error={error}
            />
          )}
        </GlassPanel>
      </div>

      {contextRailOpen && !focusMode && (
        <ConversationContextRail
          detail={detail}
          conversationId={conversationId}
          className="hidden w-[min(100%,20rem)] max-w-[20rem] shrink-0 xl:flex"
          onClose={() => setContextRailOpen(false)}
          onMeetShared={() => void loadThreadInitial()}
        />
      )}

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
              embedded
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
