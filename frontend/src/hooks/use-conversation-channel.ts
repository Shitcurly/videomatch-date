"use client";

import { useEffect, useRef } from "react";
import { getEcho, isEchoEnabled } from "@/lib/echo";
import type { Message } from "@/lib/api";

export function useConversationChannel(
  conversationId: number,
  currentUserId: number | undefined,
  onMessage: (msg: Message) => void,
) {
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!conversationId || !isEchoEnabled()) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(`conversation.${conversationId}`);

    channel.listen(".message.sent", (payload: {
      id: number;
      user_id: number;
      body: string;
      type: string;
      created_at: string;
      meet_link?: Message["meet_link"];
    }) => {
      onMessageRef.current({
        id: payload.id,
        user_id: payload.user_id,
        body: payload.body,
        type: payload.type,
        is_mine: payload.user_id === currentUserId,
        read_at: null,
        created_at: payload.created_at,
        meet_link: payload.meet_link,
      });
    });

    return () => {
      echo.leave(`conversation.${conversationId}`);
    };
  }, [conversationId, currentUserId]);
}
