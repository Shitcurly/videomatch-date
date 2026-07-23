import type { Message } from "@/lib/api";
import { plainMessagePreview } from "@/lib/message-preview";

export function isMessageDeleted(message: Message): boolean {
  return !!message.deleted_at;
}

export function canEditMessage(message: Message): boolean {
  if (!message.is_mine || isMessageDeleted(message)) return false;
  if (message.type !== "text" && message.type !== "rich_text") return false;
  // Rich messages store HTML — judge emptiness from visible text, not tags.
  return plainMessagePreview(message.body).length > 0;
}

export function canDeleteMessage(message: Message): boolean {
  if (!message.is_mine || isMessageDeleted(message)) return false;
  return ["text", "rich_text", "image", "voice", "gif", "sticker"].includes(
    message.type,
  );
}
