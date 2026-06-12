"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getEcho, isEchoEnabled, subscribeEchoConnection } from "@/lib/echo";
import type { Channel } from "laravel-echo";
import type { Message } from "@/lib/api";
import {
  dispatchChatMessage,
  type MessageSentPayload,
} from "@/lib/chat-realtime";

type WhisperChannel = {
  whisper: (event: string, data: unknown) => void;
};

type ListenAllChannel = Channel & {
  listenToAll: (callback: (eventName: string, payload: unknown) => void) => void;
};

type ConversationHandlers = {
  onMessage: (msg: Message) => void;
  onRead?: (readerId: number, readAt: string) => void;
  onReaction?: (messageId: number, reactions: Message["reactions"]) => void;
  onUpdated?: (payload: {
    id: number;
    body: string;
    edited_at: string | null;
    deleted_at: string | null;
  }) => void;
};

function normalizeEvent(eventName: string): string {
  return eventName.replace(/^\./, "");
}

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
  const channelRef = useRef<Channel | null>(null);

  useEffect(() => {
    if (!conversationId || !isEchoEnabled()) return;

    let active = true;
    const channelName = `conversation.${conversationId}`;

    const routeEvent = (eventName: string, payload: unknown) => {
      switch (normalizeEvent(eventName)) {
        case "message.sent": {
          const data = payload as MessageSentPayload;
          dispatchChatMessage({
            ...data,
            conversation_id: data.conversation_id ?? conversationId,
          });
          handlersRef.current.onMessage({
            id: data.id,
            client_message_id: data.client_message_id ?? null,
            user_id: data.user_id,
            body: data.body,
            type: data.type,
            is_mine: data.user_id === currentUserIdRef.current,
            read_at: null,
            created_at: data.created_at,
            meet_link: data.meet_link,
            attachment: data.attachment,
            reply_to: data.reply_to,
            reactions: [],
          });
          break;
        }
        case "message.reaction": {
          const data = payload as {
            message_id: number;
            reactions: Message["reactions"];
          };
          handlersRef.current.onReaction?.(data.message_id, data.reactions);
          break;
        }
        case "messages.read": {
          const data = payload as { reader_id: number; read_at: string };
          handlersRef.current.onRead?.(data.reader_id, data.read_at);
          break;
        }
        case "message.updated": {
          const data = payload as {
            id: number;
            body: string;
            edited_at: string | null;
            deleted_at: string | null;
          };
          handlersRef.current.onUpdated?.(data);
          break;
        }
        default:
          break;
      }
    };

    const bindChannel = () => {
      const echo = getEcho();
      if (!echo || !active || channelRef.current) return;

      const channel = echo.private(channelName);
      channelRef.current = channel;
      whisperChannelRef.current = channel as unknown as WhisperChannel;

      (channel as ListenAllChannel).listenToAll((eventName, payload) => {
        routeEvent(eventName, payload);
      });

      channel.listenForWhisper("typing", (e: { user_id: number }) => {
        if (e.user_id === currentUserIdRef.current) return;
        setOtherTyping(true);
        if (otherTypingTimeout.current) clearTimeout(otherTypingTimeout.current);
        otherTypingTimeout.current = setTimeout(() => setOtherTyping(false), 2500);
      });
    };

    bindChannel();

    const unsubConnection = subscribeEchoConnection((state) => {
      if (active && state === "connected") {
        bindChannel();
      }
    });

    return () => {
      active = false;
      unsubConnection();
      if (otherTypingTimeout.current) clearTimeout(otherTypingTimeout.current);
      whisperChannelRef.current = null;
      channelRef.current = null;
      getEcho()?.leave(channelName);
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
