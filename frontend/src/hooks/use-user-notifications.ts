"use client";

import { useEffect, useRef, useState } from "react";
import { getEcho, isEchoEnabled } from "@/lib/echo";

export type AppNotification = {
  id: string;
  type: "match" | "meet_link" | "message";
  title: string;
  body: string;
  href?: string;
  createdAt: number;
};

export function useUserNotifications(userId: number | undefined) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  const dismiss = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  useEffect(() => {
    if (!userId || !isEchoEnabled()) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(`user.${userId}`);

    const push = (notification: AppNotification) => {
      setNotifications((prev) => [notification, ...prev].slice(0, 8));
    };

    channel.listen(".match.created", (payload: {
      conversation_id: number | null;
      message: string;
    }) => {
      push({
        id: `match-${payload.conversation_id ?? Date.now()}`,
        type: "match",
        title: "Mutual match",
        body: payload.message,
        href: payload.conversation_id ? `/messages/${payload.conversation_id}` : "/messages",
        createdAt: Date.now(),
      });
    });

    channel.listen(".meet_link.shared", (payload: {
      conversation_id: number;
      message: string;
      creator_name: string;
    }) => {
      push({
        id: `meet-${payload.conversation_id}-${Date.now()}`,
        type: "meet_link",
        title: "Google Meet link",
        body: payload.message,
        href: `/messages/${payload.conversation_id}`,
        createdAt: Date.now(),
      });
    });

    channel.listen(".message.sent", (payload: {
      conversation_id: number;
      body: string;
      type: string;
      user_id: number;
    }) => {
      if (payload.user_id === userIdRef.current) return;
      if (payload.type === "meet_link") return;

      push({
        id: `msg-${payload.conversation_id}-${Date.now()}`,
        type: "message",
        title: "New message",
        body: payload.body,
        href: `/messages/${payload.conversation_id}`,
        createdAt: Date.now(),
      });
    });

    return () => {
      echo.leave(`user.${userId}`);
    };
  }, [userId]);

  return { notifications, dismiss };
}
