"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getEcho, isEchoEnabled } from "@/lib/echo";
import type { Message } from "@/lib/api";

type WhisperChannel = {
  whisper: (event: string, data: unknown) => void;
};

type ConversationHandlers = {
  onMessage: (msg: Message) => void;
  onRead?: (readerId: number, readAt: string) => void;
  onReaction?: (messageId: number, reactions: Message["reactions"]) => void;
};

export function useConversationChannel(
  conversationId: number,
  currentUserId: number | undefined,
  handlers: ConversationHandlers,
) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const currentUserIdRef = useRef(currentUserId);
  currentUserIdRef.current = currentUserId;

  const [otherTyping, setOtherTyping] = useState(false);

  const whisperChannelRef = useRef<WhisperChannel | null>(null);
  const whisperCooldown = useRef<ReturnType<typeof setTimeout> | null>(null);
  const otherTypingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!conversationId || !isEchoEnabled()) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(`conversation.${conversationId}`);
    whisperChannelRef.current = channel as unknown as WhisperChannel;

    channel.listen(
      ".message.sent",
      (payload: {
        id: number;
        user_id: number;
        body: string;
        type: string;
        created_at: string;
        meet_link?: Message["meet_link"];
        attachment?: Message["attachment"];
        reply_to?: Message["reply_to"];
      }) => {
        handlersRef.current.onMessage({
          id: payload.id,
          user_id: payload.user_id,
          body: payload.body,
          type: payload.type,
          is_mine: payload.user_id === currentUserIdRef.current,
          read_at: null,
          created_at: payload.created_at,
          meet_link: payload.meet_link,
          attachment: payload.attachment,
          reply_to: payload.reply_to,
          reactions: [],
        });
      },
    );

    channel.listen(
      ".message.reaction",
      (payload: { message_id: number; reactions: Message["reactions"] }) => {
        handlersRef.current.onReaction?.(payload.message_id, payload.reactions);
      },
    );

    channel.listen(
      ".messages.read",
      (payload: { reader_id: number; read_at: string }) => {
        handlersRef.current.onRead?.(payload.reader_id, payload.read_at);
      },
    );

    channel.listenForWhisper("typing", (e: { user_id: number }) => {
      if (e.user_id === currentUserIdRef.current) return;
      setOtherTyping(true);
      if (otherTypingTimeout.current) clearTimeout(otherTypingTimeout.current);
      otherTypingTimeout.current = setTimeout(() => setOtherTyping(false), 2500);
    });

    channel.error(() => {
      whisperChannelRef.current = null;
    });

    return () => {
      if (otherTypingTimeout.current) clearTimeout(otherTypingTimeout.current);
      whisperChannelRef.current = null;
      echo.leave(`conversation.${conversationId}`);
    };
  }, [conversationId]);

  const notifyTyping = useCallback(() => {
    const channel = whisperChannelRef.current;
    if (!channel || currentUserId == null) return;
    if (whisperCooldown.current) return;
    channel.whisper("typing", { user_id: currentUserId });
    whisperCooldown.current = setTimeout(() => {
      whisperCooldown.current = null;
    }, 1500);
  }, [currentUserId]);

  return { otherTyping, notifyTyping };
}
