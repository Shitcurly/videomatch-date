/**
 * Extensible chat content schema.
 * Existing `text` | `image` | `voice` | `meet_link` | `system` | `closure` stay as-is.
 * New types use `payload` for structured data; `body` holds plain preview / HTML.
 */
export type ChatMessageType =
  | "text"
  | "rich_text"
  | "gif"
  | "sticker"
  | "image"
  | "voice"
  | "meet_link"
  | "system"
  | "closure";

export type RichTextContent = {
  /** Sanitized HTML subset (p, strong, em, u, s, code, pre, ul, ol, li, blockquote, a). */
  html: string;
  /** Plain-text fallback for notifications / search / reply previews. */
  plain: string;
};

export type GifContent = {
  id: string;
  title: string;
  url: string;
  preview_url: string;
  width: number;
  height: number;
  provider: "giphy";
};

export type StickerContent = {
  pack_id: string;
  sticker_id: string;
  url: string;
  label: string;
  /** True for looping SVG/CSS or Giphy animated stickers. */
  animated?: boolean;
  preview_url?: string;
  provider?: "giphy" | "local";
  width?: number;
  height?: number;
};

export type MessagePayload = RichTextContent | GifContent | StickerContent | null;

export type SendChatMessageInput = {
  type: "text" | "rich_text" | "gif";
  body: string;
  payload?: MessagePayload;
  replyToMessageId?: number;
  clientMessageId?: string;
};
