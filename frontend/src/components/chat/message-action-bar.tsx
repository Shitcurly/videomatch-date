"use client";

import { useState } from "react";
import { Copy, MoreHorizontal, Pencil, Reply, SmilePlus, Trash2 } from "lucide-react";
import { EmojiPickerPopover } from "@/components/chat/emoji-picker-popover";
import type { Message } from "@/lib/api";
import { canDeleteMessage, canEditMessage } from "@/lib/message-actions";
import { cn } from "@/lib/utils";

function messageCopyText(message: Message): string {
  if (message.deleted_at) return "";
  if (message.type === "image") return message.body || "Photo";
  if (message.type === "voice") return message.body || "Voice message";
  if (message.type === "meet_link") return message.body || "Google Meet link";
  return message.body;
}

export function MessageActionBar({
  message,
  closed,
  onReply,
  onReact,
  onEdit,
  onDelete,
  onMore,
  compact = false,
  className,
}: {
  message: Message;
  closed: boolean;
  onReply: () => void;
  onReact: (emoji: string) => void;
  onEdit?: () => void;
  onDelete?: () => void;
  /** Mobile: open the full action sheet instead of inline overflow menu. */
  onMore?: () => void;
  /** React + Reply only — for narrow screens beside the bubble. */
  compact?: boolean;
  className?: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  if (closed || message.type === "system" || message.deleted_at) return null;

  const showEdit = !compact && canEditMessage(message) && onEdit;
  const showDelete = !compact && canDeleteMessage(message) && onDelete;

  async function copyMessage() {
    const text = messageCopyText(message);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard unavailable.
    }
    setMoreOpen(false);
  }

  const btn =
    "flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-accent-soft/50 hover:text-ink active:bg-accent-soft/60";

  return (
    <div
      className={cn("relative flex shrink-0 items-center gap-0.5", className)}
      onClick={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => setPickerOpen((v) => !v)}
          aria-label="React"
          className={btn}
        >
          <SmilePlus size={14} />
        </button>
        <EmojiPickerPopover
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={onReact}
          align={message.is_mine ? "end" : "start"}
        />
      </div>

      {!message.is_mine && (
        <button
          type="button"
          onClick={onReply}
          aria-label="Reply"
          className={btn}
        >
          <Reply size={14} />
        </button>
      )}

      {compact ? (
        onMore ? (
          <button
            type="button"
            onClick={onMore}
            aria-label="More actions"
            className={btn}
          >
            <MoreHorizontal size={14} />
          </button>
        ) : null
      ) : (
        <>
          {showEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label="Edit"
              className={btn}
            >
              <Pencil size={14} />
            </button>
          )}

          {showDelete && (
            <button
              type="button"
              onClick={() => {
                if (confirm("Delete this message?")) onDelete?.();
              }}
              aria-label="Delete"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 size={14} />
            </button>
          )}

          <button
            type="button"
            onClick={() => void copyMessage()}
            aria-label="Copy"
            className={btn}
          >
            <Copy size={14} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-label="More actions"
              className={btn}
            >
              <MoreHorizontal size={14} />
            </button>
            {moreOpen && (
              <>
                <button
                  type="button"
                  aria-hidden
                  tabIndex={-1}
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setMoreOpen(false)}
                />
                <div className="absolute bottom-full right-0 z-50 mb-1 min-w-[8rem] rounded-xl border border-accent-soft bg-surface py-1 shadow-[var(--shadow-lift)]">
                  <button
                    type="button"
                    onClick={() => void copyMessage()}
                    className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-accent-soft/40"
                  >
                    Copy text
                  </button>
                  {canDeleteMessage(message) && onDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        if (confirm("Delete this message?")) onDelete();
                      }}
                      className="block w-full px-3 py-2 text-left text-sm text-danger hover:bg-danger/10"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
