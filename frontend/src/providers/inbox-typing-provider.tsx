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
import { getEcho, isEchoEnabled } from "@/lib/echo";

type InboxTypingContextValue = {
  isTyping: (conversationId: number) => boolean;
};

const InboxTypingContext = createContext<InboxTypingContextValue>({
  isTyping: () => false,
});

export function InboxTypingProvider({
  conversationIds,
  currentUserId,
  children,
}: {
  conversationIds: number[];
  currentUserId: number | undefined;
  children: ReactNode;
}) {
  const [typingIds, setTypingIds] = useState<Set<number>>(new Set());
  const timeoutsRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    if (!currentUserId || !isEchoEnabled() || conversationIds.length === 0) {
      setTypingIds(new Set());
      return;
    }

    const echo = getEcho();
    if (!echo) return;

    const subscribed: number[] = [];

    for (const conversationId of conversationIds) {
      const channel = echo.private(`conversation.${conversationId}`);

      channel.listenForWhisper("typing", (e: { user_id: number }) => {
        if (e.user_id === currentUserId) return;

        setTypingIds((prev) => new Set([...prev, conversationId]));

        const existing = timeoutsRef.current.get(conversationId);
        if (existing) clearTimeout(existing);

        timeoutsRef.current.set(
          conversationId,
          setTimeout(() => {
            timeoutsRef.current.delete(conversationId);
            setTypingIds((prev) => {
              const next = new Set(prev);
              next.delete(conversationId);
              return next;
            });
          }, 2500),
        );
      });

      subscribed.push(conversationId);
    }

    return () => {
      for (const id of subscribed) {
        echo.leave(`conversation.${id}`);
      }
      for (const timer of timeoutsRef.current.values()) {
        clearTimeout(timer);
      }
      timeoutsRef.current.clear();
      setTypingIds(new Set());
    };
  }, [conversationIds.join(","), currentUserId]);

  const isTyping = useCallback(
    (conversationId: number) => typingIds.has(conversationId),
    [typingIds],
  );

  return (
    <InboxTypingContext.Provider value={{ isTyping }}>
      {children}
    </InboxTypingContext.Provider>
  );
}

export function useInboxTyping() {
  return useContext(InboxTypingContext);
}
