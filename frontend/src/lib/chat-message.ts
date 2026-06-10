import type { Message, MessageReplyContext } from "@/lib/api";

export type MessageDeliveryStatus = "pending" | "sent" | "failed";

export type ClientMessage = Message & {
  delivery_status?: MessageDeliveryStatus;
};

let tempIdCounter = -1;

export function nextTempMessageId(): number {
  tempIdCounter -= 1;
  return tempIdCounter;
}

export function createOptimisticMessage(
  body: string,
  userId: number,
  replyTo?: MessageReplyContext | null,
): ClientMessage {
  return {
    id: nextTempMessageId(),
    user_id: userId,
    body,
    type: "text",
    is_mine: true,
    read_at: null,
    created_at: new Date().toISOString(),
    reactions: [],
    reply_to: replyTo ?? null,
    delivery_status: "pending",
  };
}

export function isPendingMessage(m: Message): boolean {
  return (m as ClientMessage).delivery_status === "pending" || m.id < 0;
}

export function isFailedMessage(m: Message): boolean {
  return (m as ClientMessage).delivery_status === "failed";
}
