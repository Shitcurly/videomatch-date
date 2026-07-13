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

export function createClientMessageId(): string {
  return crypto.randomUUID();
}

export function createOptimisticMessage(
  body: string,
  userId: number,
  replyTo?: MessageReplyContext | null,
  clientMessageId?: string,
  opts?: {
    type?: string;
    payload?: Record<string, unknown> | null;
  },
): ClientMessage {
  return {
    id: nextTempMessageId(),
    client_message_id: clientMessageId ?? createClientMessageId(),
    user_id: userId,
    body,
    payload: opts?.payload ?? null,
    type: opts?.type ?? "text",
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

/** Merge API history with live thread state — keeps WS/pending rows a stale fetch would drop. */
export function mergeThreadMessages(
  server: Message[],
  local: ClientMessage[],
): ClientMessage[] {
  const confirmed = new Map<number, ClientMessage>();

  for (const m of server) {
    confirmed.set(m.id, { ...m, delivery_status: "sent" });
  }

  for (const m of local) {
    if (m.id > 0 && !confirmed.has(m.id)) {
      confirmed.set(m.id, {
        ...m,
        delivery_status: m.delivery_status ?? "sent",
      });
    }
  }

  const serverClientIds = new Set(
    server.map((m) => m.client_message_id).filter((id): id is string => !!id),
  );

  const pending = local.filter(
    (m) =>
      m.id < 0 &&
      (!m.client_message_id || !serverClientIds.has(m.client_message_id)),
  );

  const sorted = [...confirmed.values()].sort((a, b) => a.id - b.id);
  return [...sorted, ...pending];
}

export function syncThreadMessageRefs(
  messages: ClientMessage[],
  refs: {
    seenMessageIds: Set<number>;
    seenClientIds: Set<string>;
    lastMessageId: { current: number };
  },
): void {
  refs.seenMessageIds.clear();
  refs.seenClientIds.clear();
  let maxId = 0;

  for (const m of messages) {
    if (m.id > 0) {
      refs.seenMessageIds.add(m.id);
      if (m.id > maxId) maxId = m.id;
    }
    if (m.client_message_id) {
      refs.seenClientIds.add(m.client_message_id);
    }
  }

  refs.lastMessageId.current = Math.max(refs.lastMessageId.current, maxId);
}
