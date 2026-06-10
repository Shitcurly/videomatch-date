"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConversationContextRail } from "@/components/chat/conversation-context-rail";
import { ThreadHeader } from "@/components/chat/thread-header";
import { MessageList } from "@/components/chat/message-list";
import { ThreadComposer } from "@/components/chat/thread-composer";
import { ThreadHeaderSkeleton, ThreadSkeleton } from "@/components/chat/chat-skeletons";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { api, ApiError, type ConversationDetail, type Message } from "@/lib/api";
import {
  createOptimisticMessage,
  type ClientMessage,
  isPendingMessage,
} from "@/lib/chat-message";
import { clearDraft, getDraft, setDraft } from "@/lib/chat-drafts";
import { debounce } from "@/lib/debounce";
import { useSession } from "@/providers/session-provider";
import { useMessagesInbox } from "@/providers/messages-context";
import { isEchoEnabled } from "@/lib/echo";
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
  const [hadDraftOnLoad, setHadDraftOnLoad] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [contextOpen, setContextOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listScrollRef = useRef<HTMLDivElement>(null);
  const loadingOlderRef = useRef(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const seenMessageIdsRef = useRef(new Set<number>());
  const lastMessageIdRef = useRef(0);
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
        api.markConversationRead(conversationId).catch(() => {});
        clearUnread(conversationId);
      }, 800),
    [conversationId, clearUnread],
  );

  const reconcileMessage = useCallback(
    (msg: Message) => {
      setMessages((prev) => {
        const pendingIdx = prev.findIndex(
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

      if (!msg.is_mine) {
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
    { onMessage: reconcileMessage, onRead: handleRead, onReaction: handleReaction },
  );

  const otherOnline =
    detail?.other_user.id != null && isUserOnline(detail.other_user.id);

  const presenceLabel = otherTyping
    ? "typing…"
    : otherOnline
      ? "Online now"
      : (detail?.conversation_health.label ?? "");

  useChatRealtime(conversationId, reconcileMessage);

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
    setLoadingMessages(true);
    api
      .getMessages(conversationId)
      .then((r) => {
        setMessages(r.data.map((m) => ({ ...m, delivery_status: "sent" as const })));
        seenMessageIdsRef.current = new Set(r.data.map((m) => m.id));
        lastMessageIdRef.current = r.data.at(-1)?.id ?? 0;
        setHasMoreOlder(r.meta?.has_more ?? false);
      })
      .catch(() => setError("Could not load messages"))
      .finally(() => setLoadingMessages(false));

    setLoadingDetail(true);
    api
      .getConversation(conversationId)
      .then((r) => setDetail(r.data))
      .catch(() => setError("Could not load conversation"))
      .finally(() => setLoadingDetail(false));
  }, [conversationId]);

  const pollNewMessages = useCallback(() => {
    const sinceId = lastMessageIdRef.current;
    if (!sinceId) {
      loadThreadInitial();
      return;
    }

    api
      .getMessages(conversationId, { sinceId, markRead: false })
      .then((r) => {
        if (r.data.length === 0) return;
        for (const m of r.data) {
          reconcileMessage(m);
        }
        debouncedMarkRead();
      })
      .catch(() => {});
  }, [conversationId, loadThreadInitial, reconcileMessage, debouncedMarkRead]);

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
    lastMessageIdRef.current = 0;
    setHasMoreOlder(false);
    setError(null);
    setSuggestions([]);
    const savedDraft = getDraft(conversationId);
    setBody(savedDraft);
    setHadDraftOnLoad(!!savedDraft.trim());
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
    const intervalMs = wsConnected ? 30000 : echoConfigured ? 5000 : 8000;
    const interval = setInterval(pollNewMessages, intervalMs);
    return () => clearInterval(interval);
  }, [conversationId, wsConnected, echoConfigured, pollNewMessages]);

  useEffect(() => {
    if (loadingOlderRef.current) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(
    async (text: string, replyToId?: number) => {
      if (!text.trim() || detail?.closed_at || !currentUserId) return;

      const replyContext = replyingTo
        ? {
            id: replyingTo.id,
            user_id: replyingTo.user_id,
            type: replyingTo.type,
            preview:
              replyingTo.body ||
              (replyingTo.type === "image" ? "📷 Photo" : "🎤 Voice message"),
          }
        : null;

      const optimistic = createOptimisticMessage(text, currentUserId, replyContext);
      seenMessageIdsRef.current.add(optimistic.id);
      setMessages((prev) => [...prev, optimistic]);
      setBody("");
      const savedReply = replyingTo;
      setReplyingTo(null);
      setError(null);

      try {
        const res = await api.sendMessage(conversationId, text, replyToId);
        reconcileMessage(res.data);
        clearDraft(conversationId);
        setHadDraftOnLoad(false);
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
      await sendMessage(msg, replyingTo?.id);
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
    <div className="flex min-h-[70vh] min-w-0 flex-1 lg:grid lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-1 flex-col">
        {loadingDetail && !detail ? (
          <ThreadHeaderSkeleton />
        ) : (
          <ThreadHeader
            detail={detail}
            conversationId={conversationId}
            presenceLabel={presenceLabel}
            otherOnline={otherOnline}
            wsConnected={wsConnected}
            echoConnection={echoConnection}
            closed={closed}
            showBackOnMobile={showBackOnMobile}
            onOpenContext={() => setContextOpen(true)}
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
              replyingTo={replyingTo}
              onCancelReply={() => setReplyingTo(null)}
              otherUserName={detail?.other_user.first_name}
              starters={starters}
              suggestions={suggestions}
              hasDraft={hadDraftOnLoad && !!body.trim()}
              messageCount={messages.length}
              sending={sending}
              uploading={uploading}
              error={error}
            />
          )}
        </GlassPanel>
      </div>

      <ConversationContextRail
        detail={detail}
        conversationId={conversationId}
        className="hidden lg:flex"
        onMeetShared={loadThreadInitial}
      />

      {contextOpen && detail && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[var(--overlay-ink)]"
            aria-label="Close profile"
            onClick={() => setContextOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-surface p-4 shadow-[var(--shadow-lift)]">
            <ConversationContextRail
              detail={detail}
              conversationId={conversationId}
              className="border-0 p-0"
              onMeetShared={loadThreadInitial}
            />
            <Button
              variant="secondary"
              className="mt-4 w-full"
              onClick={() => setContextOpen(false)}
            >
              Close
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
