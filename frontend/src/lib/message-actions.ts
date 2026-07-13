import type { Message } from "@/lib/api";

const EDIT_WINDOW_MS = 15 * 60 * 1000;

export function isMessageDeleted(message: Message): boolean {
  return !!message.deleted_at;
}

export function canEditMessage(message: Message): boolean {
  if (!message.is_mine || isMessageDeleted(message)) return false;
  if (message.type !== "text" && message.type !== "rich_text") return false;
  if (!message.body.trim()) return false;
  const age = Date.now() - new Date(message.created_at).getTime();
  return age <= EDIT_WINDOW_MS;
}

export function canDeleteMessage(message: Message): boolean {
  if (!message.is_mine || isMessageDeleted(message)) return false;
  return ["text", "rich_text", "image", "voice", "gif", "sticker"].includes(
    message.type,
  );
}
