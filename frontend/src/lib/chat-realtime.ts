import type { Message } from "@/lib/api";

export const CHAT_MESSAGE_EVENT = "videomatch:chat-message";

export type MessageSentPayload = {
  id: number;
  client_message_id?: string | null;
  conversation_id: number;
  user_id: number;
  body: string;
  type: string;
  created_at: string;
  meet_link?: Message["meet_link"];
  attachment?: Message["attachment"];
  reply_to?: Message["reply_to"];
};

export function messageFromBroadcast(
  payload: MessageSentPayload,
  currentUserId?: number,
): Message {
  return {
    id: payload.id,
    client_message_id: payload.client_message_id ?? null,
    user_id: payload.user_id,
    body: payload.body,
    type: payload.type,
    is_mine: payload.user_id === currentUserId,
    read_at: null,
    created_at: payload.created_at,
    meet_link: payload.meet_link,
    attachment: payload.attachment,
    reply_to: payload.reply_to,
    reactions: [],
  };
}

export function messageToSentPayload(
  message: Message,
  conversationId: number,
): MessageSentPayload {
  return {
    id: message.id,
    client_message_id: message.client_message_id,
    conversation_id: conversationId,
    user_id: message.user_id,
    body: message.body,
    type: message.type,
    created_at: message.created_at,
    meet_link: message.meet_link,
    attachment: message.attachment,
    reply_to: message.reply_to,
  };
}

const recentDispatchedKeys = new Set<string>();

export function dispatchChatMessage(payload: MessageSentPayload): void {
  if (typeof window === "undefined") return;

  const key = `${payload.conversation_id}:${payload.id}`;
  if (recentDispatchedKeys.has(key)) return;
  recentDispatchedKeys.add(key);
  setTimeout(() => recentDispatchedKeys.delete(key), 10_000);

  window.dispatchEvent(
    new CustomEvent<MessageSentPayload>(CHAT_MESSAGE_EVENT, { detail: payload }),
  );
}
