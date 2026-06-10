"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { getEcho, isEchoEnabled } from "@/lib/echo";

type PresenceContextValue = {
  isUserOnline: (userId: number) => boolean;
};

const PresenceContext = createContext<PresenceContextValue>({
  isUserOnline: () => false,
});

export function PresenceProvider({
  userId,
  children,
}: {
  userId: number | undefined;
  children: ReactNode;
}) {
  const [onlineIds, setOnlineIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!userId || !isEchoEnabled()) {
      setOnlineIds(new Set());
      return;
    }

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.join("app.online");

    channel
      .here((users: { id: number }[]) => {
        setOnlineIds(new Set(users.map((u) => u.id)));
      })
      .joining((u: { id: number }) => {
        setOnlineIds((prev) => new Set([...prev, u.id]));
      })
      .leaving((u: { id: number }) => {
        setOnlineIds((prev) => {
          const next = new Set(prev);
          next.delete(u.id);
          return next;
        });
      })
      .error(() => {
        setOnlineIds(new Set());
      });

    return () => {
      echo.leave("app.online");
      setOnlineIds(new Set());
    };
  }, [userId]);

  const isUserOnline = useCallback(
    (id: number) => id !== userId && onlineIds.has(id),
    [onlineIds, userId],
  );

  return (
    <PresenceContext.Provider value={{ isUserOnline }}>
      {children}
    </PresenceContext.Provider>
  );
}

export function usePresence() {
  return useContext(PresenceContext);
}
