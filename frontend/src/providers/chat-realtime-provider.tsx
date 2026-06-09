"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { getEcho, isEchoEnabled } from "@/lib/echo";
import {
  dispatchChatMessage,
  messageFromBroadcast,
  type MessageSentPayload,
} from "@/lib/chat-realtime";
import type { Message } from "@/lib/api";

type ConversationHandler = (message: Message) => void;

type ChatRealtimeContextValue = {
  subscribeConversation: (
    conversationId: number,
    handler: ConversationHandler,
  ) => () => void;
};

const ChatRealtimeContext = createContext<ChatRealtimeContextValue | null>(null);

export function ChatRealtimeProvider({
  userId,
  children,
}: {
  userId: number | undefined;
  children: ReactNode;
}) {
  const handlersRef = useRef(new Map<number, Set<ConversationHandler>>());
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  const subscribeConversation = useCallback(
    (conversationId: number, handler: ConversationHandler) => {
      const map = handlersRef.current;
      if (!map.has(conversationId)) {
        map.set(conversationId, new Set());
      }
      map.get(conversationId)!.add(handler);

      return () => {
        const set = map.get(conversationId);
        if (!set) return;
        set.delete(handler);
        if (set.size === 0) map.delete(conversationId);
      };
    },
    [],
  );

  useEffect(() => {
    if (!userId || !isEchoEnabled()) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(`user.${userId}`);

    channel.listen(".message.sent", (payload: MessageSentPayload) => {
      dispatchChatMessage(payload);

      const message = messageFromBroadcast(payload, userIdRef.current);
      const handlers = handlersRef.current.get(payload.conversation_id);
      handlers?.forEach((handler) => handler(message));
    });

    return () => {
      // NotificationProvider owns user-channel lifecycle; only detach our listener.
      channel.stopListening(".message.sent");
    };
  }, [userId]);

  return (
    <ChatRealtimeContext.Provider value={{ subscribeConversation }}>
      {children}
    </ChatRealtimeContext.Provider>
  );
}

/** Subscribe to incoming messages for a conversation via the global user channel. */
export function useChatRealtime(
  conversationId: number | undefined,
  onMessage: (message: Message) => void,
) {
  const ctx = useContext(ChatRealtimeContext);
  if (!ctx) {
    throw new Error("useChatRealtime must be used within ChatRealtimeProvider");
  }

  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!conversationId) return;

    return ctx.subscribeConversation(conversationId, (msg) => {
      onMessageRef.current(msg);
    });
  }, [conversationId, ctx.subscribeConversation]);
}
