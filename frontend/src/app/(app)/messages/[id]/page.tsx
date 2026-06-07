"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Send, Sparkles, Wifi, WifiOff } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { MeetLinkMessage } from "@/components/chat/meet-link-message";
import { MeetLinkPanel } from "@/components/chat/meet-link-panel";
import { api, ApiError, type Message } from "@/lib/api";
import { cn } from "@/lib/utils";
import { isEchoEnabled } from "@/lib/echo";
import { useConversationChannel } from "@/hooks/use-conversation-channel";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const conversationId = Number(id);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number>();
  const [body, setBody] = useState("");
  const [starters, setStarters] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const live = isEchoEnabled();

  const appendMessage = useCallback((msg: Message) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  }, []);

  useConversationChannel(conversationId, currentUserId, appendMessage);

  useEffect(() => {
    if (!conversationId) return;
    api.getProfile().then((r) => setCurrentUserId(r.data.user.id));
    api.getMessages(conversationId).then((r) => setMessages(r.data)).catch((e: ApiError) => setError(e.message));
    api.getStarters(conversationId).then((r) => setStarters(r.data)).catch(() => {});
  }, [conversationId]);

  useEffect(() => {
    if (live) return;
    const interval = setInterval(() => {
      api.getMessages(conversationId).then((r) => setMessages(r.data)).catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [conversationId, live]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text?: string) {
    const msg = text ?? body.trim();
    if (!msg) return;
    setSending(true);
    try {
      const res = await api.sendMessage(conversationId, msg);
      appendMessage(res.data);
      setBody("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Send failed");
    } finally {
      setSending(false);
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

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-4 mb-6">
        <Link
          href="/messages"
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft size={16} />
          Messages
        </Link>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-xs text-ink-muted">
            {live ? <Wifi size={14} className="text-sage" /> : <WifiOff size={14} />}
            {live ? "Live" : "Polling"}
          </span>
          <Button variant="ghost" size="sm" onClick={closeKindly}>
            Close with kindness
          </Button>
        </div>
      </div>

      <MeetLinkPanel
        conversationId={conversationId}
        onShared={() => {
          api.getMessages(conversationId).then((r) => setMessages(r.data)).catch(() => {});
        }}
      />

      <GlassPanel className="mt-4 flex flex-col min-h-[60vh] max-h-[70vh]">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) =>
            m.type === "meet_link" ? (
              <div key={m.id} className={cn(m.is_mine ? "ml-auto" : "mr-auto")}>
                <MeetLinkMessage message={m} />
              </div>
            ) : (
              <div
                key={m.id}
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-2 text-sm",
                  m.type === "system"
                    ? "mx-auto bg-accent-soft/50 text-ink-muted text-center"
                    : m.is_mine
                      ? "ml-auto bg-accent text-ink"
                      : "bg-surface border border-accent-soft text-ink",
                  m.type === "closure" && "bg-sage/20 italic",
                )}
              >
                {m.body}
                {m.read_at && m.is_mine && (
                  <p className="mt-1 text-[10px] opacity-70">Read</p>
                )}
              </div>
            ),
          )}
          <div ref={bottomRef} />
        </div>

        {starters.length > 0 && messages.length <= 2 && (
          <div className="border-t border-accent-soft px-4 py-3">
            <p className="text-xs text-ink-muted mb-2 flex items-center gap-1">
              <Sparkles size={12} /> Conversation atelier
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

        <form
          className="flex gap-2 border-t border-accent-soft p-4"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write something thoughtful…"
            className="flex-1 rounded-xl border border-accent-soft bg-canvas px-4 py-2 text-sm outline-none focus:border-accent"
          />
          <Button type="submit" size="sm" disabled={sending} className="gap-1">
            <Send size={16} />
          </Button>
        </form>
      </GlassPanel>
    </AppShell>
  );
}
