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
import { isEchoEnabled } from "@/lib/echo";
import { subscribePrivateChannel } from "@/lib/echo-subscriptions";
import {
  shouldShowToast,
  type InboxNotification,
  type ToastNotification,
} from "@/lib/notifications";
import { showSystemNotification } from "@/lib/push";

type NotificationContextValue = {
  inbox: InboxNotification[];
  toasts: ToastNotification[];
  unreadCount: number;
  loading: boolean;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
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
      void showSystemNotification(notification);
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

    return subscribePrivateChannel(
      `user.${userId}`,
      "notification.created",
      (payload) => {
        const data = payload as {
          id: string;
          type: InboxNotification["type"];
          title: string;
          body: string;
          href?: string | null;
          meta?: Record<string, unknown>;
          created_at: string;
          unread_count: number;
        };
        upsertInbox(toInboxNotification(data), data.unread_count);
      },
    );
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

  const remove = useCallback(async (id: string) => {
    // Optimistically drop it and any pending toast; reconcile the unread count
    // from the server, and resync if the request fails.
    setInbox((prev) => prev.filter((n) => n.id !== id));
    setToasts((prev) => prev.filter((t) => t.id !== id));
    try {
      const res = await api.deleteNotification(id);
      setUnreadCount(res.unread_count);
    } catch {
      void refresh();
    }
  }, [refresh]);

  const clearAll = useCallback(async () => {
    setInbox([]);
    setToasts([]);
    setUnreadCount(0);
    try {
      await api.clearAllNotifications();
    } catch {
      void refresh();
    }
  }, [refresh]);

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
        remove,
        clearAll,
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
