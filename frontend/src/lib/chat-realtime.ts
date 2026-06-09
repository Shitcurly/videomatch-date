import type { Message } from "@/lib/api";

export const CHAT_MESSAGE_EVENT = "videomatch:chat-message";

export type MessageSentPayload = {
  id: number;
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

export function dispatchChatMessage(payload: MessageSentPayload): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<MessageSentPayload>(CHAT_MESSAGE_EVENT, { detail: payload }),
  );
}
