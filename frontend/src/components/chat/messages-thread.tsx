"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ImagePlus, Reply, Send, Sparkles, Wifi, WifiOff, X } from "lucide-react";
import { MeetLinkMessage } from "@/components/chat/meet-link-message";
import { MeetLinkPanel } from "@/components/chat/meet-link-panel";
import { ConversationContextRail } from "@/components/chat/conversation-context-rail";
import { SafetyMenu } from "@/components/chat/safety-menu";
import { MessageReactions } from "@/components/chat/message-reactions";
import { VoiceRecorder } from "@/components/chat/voice-recorder";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { useMessagesInbox } from "@/providers/messages-context";
import { api, ApiError, type ConversationDetail, type Message } from "@/lib/api";
import { groupMessagesByDay } from "@/lib/chat-utils";
import { cn } from "@/lib/utils";
import { isEchoEnabled } from "@/lib/echo";
import { useConversationChannel } from "@/hooks/use-conversation-channel";
import { useEchoConnection } from "@/hooks/use-echo-connection";
import { useChatRealtime } from "@/providers/chat-realtime-provider";

type MessagesThreadProps = {
  conversationId: number;
  showBackOnMobile?: boolean;
};

export function MessagesThread({
  conversationId,
  showBackOnMobile = true,
}: MessagesThreadProps) {
  const { refresh: refreshInbox } = useMessagesInbox();
  const [messages, setMessages] = useState<Message[]>([]);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number>();
  const [body, setBody] = useState("");
  const [starters, setStarters] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [contextOpen, setContextOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const echoConnection = useEchoConnection();
  const wsConnected = echoConnection === "connected";
  const echoConfigured = isEchoEnabled();

  const appendMessage = useCallback(
    (msg: Message) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      // Mark incoming messages as read so the sender sees the receipt live.
      if (!msg.is_mine) {
        api.markConversationRead(conversationId).catch(() => {});
      }
      void refreshInbox();
    },
    [conversationId, refreshInbox],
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
          // Preserve the viewer's own "reacted" flags (the broadcast omits them).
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

  const { otherOnline, otherTyping, notifyTyping } = useConversationChannel(
    conversationId,
    currentUserId,
    { onMessage: appendMessage, onRead: handleRead, onReaction: handleReaction },
  );

  // Global user-channel fan-in — delivers messages even when conversation
  // channel subscription is slow to establish or the user navigated from inbox.
  useChatRealtime(conversationId, appendMessage);

  async function toggleReaction(messageId: number, emoji: string) {
    try {
      const res = await api.reactToMessage(conversationId, messageId, emoji);
      setMessages((prev) => prev.map((m) => (m.id === messageId ? res.data : m)));
    } catch {
      // Non-critical; ignore failures.
    }
  }

  const loadThread = useCallback(() => {
    api.getMessages(conversationId).then((r) => setMessages(r.data)).catch(() => {});
    api.getConversation(conversationId).then((r) => setDetail(r.data)).catch(() => {});
    void refreshInbox();
  }, [conversationId, refreshInbox]);

  useEffect(() => {
    if (!conversationId) return;
    api
      .getProfile()
      .then((r) => setCurrentUserId(r.data.user.id))
      .catch((e) => {
        if (e instanceof ApiError && e.status === 0) {
          setError(e.message);
        }
      });
    loadThread();
    api.getStarters(conversationId).then((r) => setStarters(r.data)).catch(() => {});
  }, [conversationId, loadThread]);

  useEffect(() => {
    if (wsConnected) return;
    const intervalMs = echoConfigured ? 2000 : 5000;
    const interval = setInterval(loadThread, intervalMs);
    return () => clearInterval(interval);
  }, [conversationId, wsConnected, echoConfigured, loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text?: string) {
    const msg = text ?? body.trim();
    if (!msg || detail?.closed_at) return;
    setSending(true);
    try {
      const res = await api.sendMessage(conversationId, msg, replyingTo?.id);
      appendMessage(res.data);
      setBody("");
      setReplyingTo(null);
      api.getConversation(conversationId).then((r) => setDetail(r.data)).catch(() => {});
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Send failed");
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
      appendMessage(res.data);
      setBody("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send attachment");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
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

  const messageGroups = groupMessagesByDay(messages);
  const closed = !!detail?.closed_at;
  const lastMineId = [...messages].reverse().find((m) => m.is_mine && m.type !== "system")?.id;

  const readIndicator = (m: Message) =>
    m.is_mine && m.id === lastMineId ? (
      <p className="mt-1 text-[10px] opacity-70">{m.read_at ? "Read" : "Sent"}</p>
    ) : null;

  function renderBubble(m: Message) {
    if (m.type === "meet_link") {
      return <MeetLinkMessage message={m} />;
    }

    if (m.type === "image" && m.attachment) {
      return (
        <div
          className={cn(
            "max-w-[75%] overflow-hidden rounded-2xl border",
            m.is_mine ? "border-accent/40" : "border-accent-soft",
          )}
        >
          <a href={m.attachment.url} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={m.attachment.url}
              alt={m.attachment.name ?? "Shared image"}
              className="max-h-80 w-full object-cover"
            />
          </a>
          {m.body && <p className="bg-surface px-3 py-2 text-sm text-ink">{m.body}</p>}
          <div className="bg-surface px-3 pb-1">{readIndicator(m)}</div>
        </div>
      );
    }

    if (m.type === "voice" && m.attachment) {
      return (
        <div
          className={cn(
            "max-w-[80%] rounded-2xl border px-3 py-2",
            m.is_mine ? "border-accent/40 bg-accent/10" : "border-accent-soft bg-surface",
          )}
        >
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio controls src={m.attachment.url} className="h-10 w-56 max-w-full" />
          {m.body && <p className="mt-1 text-sm text-ink">{m.body}</p>}
          {readIndicator(m)}
        </div>
      );
    }

    return (
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          m.type === "system"
            ? "mx-auto bg-accent-soft/50 text-center text-ink-muted"
            : m.is_mine
              ? "bg-accent text-ink shadow-[var(--shadow-accent)]"
              : "border border-accent-soft bg-surface text-ink",
          m.type === "closure" && "bg-sage/20 italic",
        )}
      >
        {m.body}
        {readIndicator(m)}
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] min-w-0 flex-1 lg:grid lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-accent-soft/60 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            {showBackOnMobile && (
              <Link
                href="/messages"
                className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink lg:hidden"
              >
                <ArrowLeft size={16} />
                Inbox
              </Link>
            )}
            {detail && (
              <button
                type="button"
                onClick={() => setContextOpen(true)}
                className="flex min-w-0 items-center gap-3 text-left lg:hidden"
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-accent-soft">
                  {detail.other_user.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={detail.other_user.avatar_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-display text-accent">
                      {detail.other_user.first_name[0]}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-lg text-ink">
                    {detail.other_user.first_name}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {detail.conversation_health.label}
                  </p>
                </div>
              </button>
            )}
            {detail && (
              <div className="hidden min-w-0 lg:block">
                <p className="font-display text-xl text-ink">{detail.other_user.first_name}</p>
                <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                  {otherOnline && (
                    <span className="inline-block h-2 w-2 rounded-full bg-sage" aria-hidden />
                  )}
                  {otherTyping
                    ? "typing…"
                    : otherOnline
                      ? "Online now"
                      : detail.conversation_health.label}
                </p>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="flex items-center gap-1 text-xs text-ink-muted">
              {wsConnected ? (
                <Wifi size={14} className="text-sage" />
              ) : (
                <WifiOff size={14} />
              )}
              {wsConnected
                ? "Live"
                : echoConnection === "connecting"
                  ? "Connecting…"
                  : echoConfigured
                    ? "Polling"
                    : "Polling"}
            </span>
            {!closed && (
              <Button variant="ghost" size="sm" onClick={closeKindly}>
                Close kindly
              </Button>
            )}
            {detail && (
              <SafetyMenu
                userId={detail.other_user.id}
                userName={detail.other_user.first_name}
                conversationId={conversationId}
                onBlocked={() => {
                  window.location.href = "/messages";
                }}
              />
            )}
          </div>
        </div>

        {!closed && (
          <MeetLinkPanel
            conversationId={conversationId}
            onShared={loadThread}
          />
        )}

        <GlassPanel className="mt-4 flex min-h-0 flex-1 flex-col lg:max-h-[calc(100vh-14rem)]">
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messageGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-3 text-center text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                  {group.label}
                </p>
                <div className="space-y-3">
                  {group.messages.map((m) => {
                    if (m.type === "system") {
                      return (
                        <div key={m.id} className="flex flex-col items-center">
                          {renderBubble(m)}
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
                          {renderBubble(m)}
                          {!closed && (
                            <button
                              type="button"
                              onClick={() => setReplyingTo(m)}
                              aria-label="Reply"
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted opacity-0 transition-opacity hover:bg-accent-soft/40 hover:text-ink group-hover:opacity-100"
                            >
                              <Reply size={14} />
                            </button>
                          )}
                        </div>
                        <MessageReactions
                          reactions={m.reactions ?? []}
                          onToggle={(emoji) => void toggleReaction(m.id, emoji)}
                          align={m.is_mine ? "end" : "start"}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {otherTyping && !closed && (
              <div className="mr-auto flex max-w-[60%] items-center gap-1 rounded-2xl border border-accent-soft bg-surface px-4 py-3">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted" />
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {!closed && starters.length > 0 && messages.length <= 2 && (
            <div className="border-t border-accent-soft px-4 py-3">
              <p className="mb-2 flex items-center gap-1 text-xs text-ink-muted">
                <Sparkles size={12} />
                Conversation starters
              </p>
              <div className="flex flex-wrap gap-2">
                {starters.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full bg-accent-soft/60 px-3 py-1 text-xs text-ink hover:bg-accent-soft"
                  >
                    {s.length > 48 ? `${s.slice(0, 48)}…` : s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && <p className="px-4 text-sm text-danger">{error}</p>}

          {closed ? (
            <p className="border-t border-accent-soft px-4 py-4 text-center text-sm text-ink-muted">
              This conversation has been closed.
            </p>
          ) : (
            <div className="border-t border-accent-soft">
              {replyingTo && (
                <div className="flex items-center gap-2 px-4 pt-3">
                  <div className="min-w-0 flex-1 border-l-2 border-accent pl-2">
                    <p className="text-[11px] font-medium text-accent">
                      Replying to {replyingTo.is_mine ? "yourself" : detail?.other_user.first_name}
                    </p>
                    <p className="line-clamp-1 text-xs text-ink-muted">
                      {replyingTo.reply_to?.preview ??
                        (replyingTo.type === "image"
                          ? "📷 Photo"
                          : replyingTo.type === "voice"
                            ? "🎤 Voice message"
                            : replyingTo.body)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    aria-label="Cancel reply"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-accent-soft/40 hover:text-ink"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
              <form
                className="flex gap-2 p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp,audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadAttachment(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || sending}
                  aria-label="Attach image"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-soft text-ink-muted transition-colors hover:bg-accent-soft/40 hover:text-ink disabled:opacity-50"
                >
                  <ImagePlus size={18} />
                </button>
                <VoiceRecorder
                  onRecorded={(file) => void uploadAttachment(file)}
                  disabled={uploading || sending}
                />
                <input
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    notifyTyping();
                  }}
                  placeholder={uploading ? "Sending…" : "Write something thoughtful…"}
                  className="flex-1 rounded-xl border border-accent-soft bg-canvas px-4 py-2.5 text-sm outline-none focus:border-accent"
                />
                <Button type="submit" size="sm" disabled={sending || uploading} className="gap-1">
                  <Send size={16} />
                </Button>
              </form>
            </div>
          )}
        </GlassPanel>
      </div>

      <ConversationContextRail detail={detail} className="hidden lg:flex" />

      {contextOpen && detail && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[var(--overlay-ink)]"
            aria-label="Close profile"
            onClick={() => setContextOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-surface p-4 shadow-[var(--shadow-lift)]">
            <ConversationContextRail detail={detail} className="border-0 p-0" />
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
