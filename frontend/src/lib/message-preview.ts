import { htmlToPlainText } from "@/lib/sanitize-chat-html";

/** Plain, single-line preview safe for inbox rows, reply quotes, and menus. */
export function plainMessagePreview(body: string | null | undefined): string {
  if (!body) return "";
  return htmlToPlainText(body).replace(/\s+/g, " ").trim();
}

export function messagePreview(
  type: string,
  body: string | null | undefined,
): string {
  const plain = plainMessagePreview(body);

  switch (type) {
    case "image":
      return plain ? `📷 ${plain}` : "📷 Photo";
    case "voice":
      return "🎤 Voice message";
    case "meet_link":
      return "Shared a Google Meet link";
    case "gif":
      return "GIF";
    case "sticker":
      return "Sticker";
    case "closure":
      return "Closed the conversation";
    default:
      return plain || "Message";
  }
}
