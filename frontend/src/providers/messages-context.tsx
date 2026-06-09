"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, type Conversation } from "@/lib/api";
import { CHAT_MESSAGE_EVENT, type MessageSentPayload } from "@/lib/chat-realtime";

type MessagesContextValue = {
  conversations: Conversation[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const MessagesContext = createContext<MessagesContextValue | null>(null);

export function MessagesProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await api.getConversations();
      setConversations(res.data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load conversations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Bump inbox when any message arrives over the user channel.
  useEffect(() => {
    const onMessage = () => void refresh();
    window.addEventListener(CHAT_MESSAGE_EVENT, onMessage);
    return () => window.removeEventListener(CHAT_MESSAGE_EVENT, onMessage);
  }, [refresh]);

  return (
    <MessagesContext.Provider value={{ conversations, loading, error, refresh }}>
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
