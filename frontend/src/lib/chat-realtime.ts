import type { Message } from "@/lib/api";

export const CHAT_MESSAGE_EVENT = "videomatch:chat-message";

export type MessageSentPayload = {
  id: number;
  client_message_id?: string | null;
  conversation_id: number;
  user_id: number;
  body: string;
  payload?: Record<string, unknown> | null;
  type: string;
  created_at: string;
  meet_link?: Message["meet_link"];
  attachment?: Message["attachment"];
  reply_to?: Message["reply_to"];
};

const MAX_BUFFER_PER_CONVERSATION = 100;
const conversationMessageBuffer = new Map<number, Map<number, MessageSentPayload>>();

function bufferChatMessage(payload: MessageSentPayload): void {
  let byId = conversationMessageBuffer.get(payload.conversation_id);
  if (!byId) {
    byId = new Map();
    conversationMessageBuffer.set(payload.conversation_id, byId);
  }

  byId.set(payload.id, payload);

  if (byId.size > MAX_BUFFER_PER_CONVERSATION) {
    const oldest = [...byId.keys()].sort((a, b) => a - b)[0];
    if (oldest != null) byId.delete(oldest);
  }
}

/** Replay WS messages that arrived while the thread was not mounted or missed dedupe. */
export function replayBufferedMessages(
  conversationId: number,
  onMessage: (message: Message) => void,
  currentUserId?: number,
): void {
  const byId = conversationMessageBuffer.get(conversationId);
  if (!byId || byId.size === 0) return;

  for (const payload of [...byId.values()].sort((a, b) => a.id - b.id)) {
    onMessage(messageFromBroadcast(payload, currentUserId));
  }
}

export function messageFromBroadcast(
  payload: MessageSentPayload,
  currentUserId?: number,
): Message {
  return {
    id: payload.id,
    client_message_id: payload.client_message_id ?? null,
    user_id: payload.user_id,
    body: payload.body,
    payload: payload.payload ?? null,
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
    payload: message.payload ?? null,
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

  bufferChatMessage(payload);

  const key = `${payload.conversation_id}:${payload.id}`;
  if (recentDispatchedKeys.has(key)) return;
  recentDispatchedKeys.add(key);
  setTimeout(() => recentDispatchedKeys.delete(key), 10_000);

  window.dispatchEvent(
    new CustomEvent<MessageSentPayload>(CHAT_MESSAGE_EVENT, { detail: payload }),
  );
}
