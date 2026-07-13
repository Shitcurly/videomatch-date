"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api, type Conversation } from "@/lib/api";
import {
  CHAT_MESSAGE_EVENT,
  type MessageSentPayload,
} from "@/lib/chat-realtime";

type MessagesContextValue = {
  conversations: Conversation[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  clearUnread: (conversationId: number) => void;
  togglePin: (conversationId: number, pinned: boolean) => Promise<void>;
};

function sortInbox(conversations: Conversation[]): Conversation[] {
  return [...conversations].sort((a, b) => {
    const pinA = a.is_pinned ? 1 : 0;
    const pinB = b.is_pinned ? 1 : 0;
    if (pinA !== pinB) return pinB - pinA;

    const unreadA = a.unread_count > 0 ? 1 : 0;
    const unreadB = b.unread_count > 0 ? 1 : 0;
    if (unreadA !== unreadB) return unreadB - unreadA;

    const turnA = a.your_turn ? 1 : 0;
    const turnB = b.your_turn ? 1 : 0;
    if (turnA !== turnB) return turnB - turnA;

    const timeA = a.last_message?.created_at ?? a.matched_at;
    const timeB = b.last_message?.created_at ?? b.matched_at;
    return new Date(timeB).getTime() - new Date(timeA).getTime();
  });
}

const MessagesContext = createContext<MessagesContextValue | null>(null);

function previewFromPayload(payload: MessageSentPayload): string {
  if (payload.type === "image") return "📷 Photo";
  if (payload.type === "voice") return "🎤 Voice message";
  if (payload.type === "meet_link") return "Shared a Google Meet link";
  if (payload.type === "gif") return "GIF";
  if (payload.type === "sticker") return "Sticker";
  if (payload.type === "rich_text") {
    return payload.body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || "Message";
  }
  return payload.body;
}

function patchConversations(
  prev: Conversation[],
  payload: MessageSentPayload,
): Conversation[] {
  const idx = prev.findIndex((c) => c.id === payload.conversation_id);
  if (idx === -1) return prev;

  const viewing =
    typeof window !== "undefined" &&
    window.location.pathname === `/messages/${payload.conversation_id}`;

  const current = prev[idx];
  const preview = previewFromPayload(payload);

  if (
    current.last_message?.created_at === payload.created_at &&
    current.last_message?.user_id === payload.user_id &&
    current.last_message?.body === preview
  ) {
    return prev;
  }

  const updated: Conversation = {
    ...current,
    last_message: {
      body: preview,
      type: payload.type,
      user_id: payload.user_id,
      created_at: payload.created_at,
    },
    unread_count: viewing ? 0 : current.unread_count + 1,
    your_turn: false,
  };

  const rest = prev.filter((_, i) => i !== idx);
  return [updated, ...rest];
}

export function MessagesProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const conversationsRef = useRef<Conversation[]>([]);
  conversationsRef.current = conversations;
  const pendingFetchRef = useRef<Set<number>>(new Set());

  const refresh = useCallback(async () => {
    try {
      const res = await api.getConversations();
      setConversations(sortInbox(res.data));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load conversations");
    } finally {
      setLoading(false);
    }
  }, []);

  const clearUnread = useCallback((conversationId: number) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, unread_count: 0, your_turn: false }
          : c,
      ),
    );
  }, []);

  const togglePin = useCallback(async (conversationId: number, pinned: boolean) => {
    setConversations((prev) =>
      sortInbox(
        prev.map((c) =>
          c.id === conversationId ? { ...c, is_pinned: pinned } : c,
        ),
      ),
    );

    try {
      if (pinned) {
        await api.pinConversation(conversationId);
      } else {
        await api.unpinConversation(conversationId);
      }
    } catch {
      setConversations((prev) =>
        sortInbox(
          prev.map((c) =>
            c.id === conversationId ? { ...c, is_pinned: !pinned } : c,
          ),
        ),
      );
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Patch a single row locally — avoids refetching the whole inbox per message.
  useEffect(() => {
    const onMessage = (event: Event) => {
      const payload = (event as CustomEvent<MessageSentPayload>).detail;
      if (!payload) return;

      const known = conversationsRef.current.some(
        (c) => c.id === payload.conversation_id,
      );

      // A message can arrive for a conversation that isn't in the inbox yet —
      // e.g. the first message right after a mutual match is confirmed. Without
      // this, patchConversations would drop it and the recipient would never see
      // the new thread until a manual refresh. Pull it in (deduped per id).
      if (!known) {
        if (!pendingFetchRef.current.has(payload.conversation_id)) {
          pendingFetchRef.current.add(payload.conversation_id);
          void refresh().finally(() => {
            pendingFetchRef.current.delete(payload.conversation_id);
          });
        }
        return;
      }

      setConversations((prev) => patchConversations(prev, payload));
    };
    window.addEventListener(CHAT_MESSAGE_EVENT, onMessage);
    return () => window.removeEventListener(CHAT_MESSAGE_EVENT, onMessage);
  }, [refresh]);

  return (
    <MessagesContext.Provider
      value={{ conversations, loading, error, refresh, clearUnread, togglePin }}
    >
      {children}
    </MessagesContext.Provider>
  );
}

export function useMessagesInbox() {
  const ctx = useContext(MessagesContext);
  if (!ctx) {
    throw new Error("useMessagesInbox must be used within MessagesProvider");
  }
  return ctx;
}

export function useMessagesInboxOptional() {
  return useContext(MessagesContext);
}

export function useUnreadMessageCount(): number {
  const ctx = useMessagesInboxOptional();
  if (!ctx) return 0;
  return ctx.conversations.reduce((sum, c) => sum + c.unread_count, 0);
}
