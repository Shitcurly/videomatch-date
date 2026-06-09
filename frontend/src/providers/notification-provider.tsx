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
import { api } from "@/lib/api";
import { getEcho, isEchoEnabled } from "@/lib/echo";
import {
  shouldShowToast,
  type InboxNotification,
  type ToastNotification,
} from "@/lib/notifications";

type NotificationContextValue = {
  inbox: InboxNotification[];
  toasts: ToastNotification[];
  unreadCount: number;
  loading: boolean;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  dismissToast: (toastKey: string) => void;
  refresh: () => Promise<void>;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

function toInboxNotification(payload: {
  id: string;
  type: InboxNotification["type"];
  title: string;
  body: string;
  href?: string | null;
  meta?: Record<string, unknown>;
  created_at: string;
  read_at?: string | null;
}): InboxNotification {
  return {
    id: payload.id,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    href: payload.href ?? null,
    meta: payload.meta ?? {},
    created_at: payload.created_at,
    read_at: payload.read_at ?? null,
  };
}

export function NotificationProvider({
  userId,
  children,
}: {
  userId: number | undefined;
  children: ReactNode;
}) {
  const [inbox, setInbox] = useState<InboxNotification[]>([]);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  const pushToast = useCallback((notification: InboxNotification) => {
    if (!shouldShowToast(notification)) return;

    setToasts((prev) => {
      const toastKey = `toast-${notification.id}`;
      if (prev.some((t) => t.toastKey === toastKey)) return prev;
      return [{ ...notification, toastKey }, ...prev].slice(0, 5);
    });
  }, []);

  const refresh = useCallback(async () => {
    if (!userIdRef.current) return;
    setLoading(true);
    try {
      const res = await api.getNotifications();
      setInbox(res.data);
      setUnreadCount(res.unread_count);
    } finally {
      setLoading(false);
    }
  }, []);

  const upsertInbox = useCallback(
    (notification: InboxNotification, nextUnreadCount?: number) => {
      setInbox((prev) => {
        const without = prev.filter((n) => n.id !== notification.id);
        return [notification, ...without].slice(0, 50);
      });
      if (typeof nextUnreadCount === "number") {
        setUnreadCount(nextUnreadCount);
      } else if (!notification.read_at) {
        setUnreadCount((c) => c + 1);
      }
      pushToast(notification);
    },
    [pushToast],
  );

  useEffect(() => {
    if (!userId) {
      setInbox([]);
      setToasts([]);
      setUnreadCount(0);
      return;
    }
    void refresh();
  }, [userId, refresh]);

  useEffect(() => {
    if (!userId || !isEchoEnabled()) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(`user.${userId}`);

    channel.listen(
      ".notification.created",
      (payload: {
        id: string;
        type: InboxNotification["type"];
        title: string;
        body: string;
        href?: string | null;
        meta?: Record<string, unknown>;
        created_at: string;
        unread_count: number;
      }) => {
        upsertInbox(toInboxNotification(payload), payload.unread_count);
      },
    );

    return () => {
      echo.leave(`user.${userId}`);
    };
  }, [userId, upsertInbox]);

  const markRead = useCallback(async (id: string) => {
    const res = await api.markNotificationRead(id);
    setInbox((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, read_at: new Date().toISOString() } : n,
      ),
    );
    setUnreadCount(res.unread_count);
  }, []);

  const markAllRead = useCallback(async () => {
    await api.markAllNotificationsRead();
    setInbox((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })),
    );
    setUnreadCount(0);
  }, []);

  const dismissToast = useCallback((toastKey: string) => {
    setToasts((prev) => prev.filter((t) => t.toastKey !== toastKey));
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        inbox,
        toasts,
        unreadCount,
        loading,
        markRead,
        markAllRead,
        dismissToast,
        refresh,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return ctx;
}
