"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const [moreCoords, setMoreCoords] = useState<{ bottom: number; left: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    if (!moreOpen) {
      setMoreCoords(null);
      return;
    }

    function place() {
      const button = moreButtonRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      const width = 128; // matches min-w-[8rem]
      const margin = 4;
      const left = Math.max(
        8,
        Math.min(rect.right - width, window.innerWidth - width - 8),
      );
      const bottom = Math.max(8, window.innerHeight - rect.top + margin);
      setMoreCoords({ bottom, left });
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [moreOpen]);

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
      className={cn(
        "relative flex shrink-0 items-center gap-0.5 rounded-full border border-accent-soft bg-surface p-0.5 shadow-[var(--shadow-lift)]",
        className,
      )}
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

      <button
        type="button"
        onClick={onReply}
        aria-label="Reply"
        title="Reply"
        className={btn}
      >
        <Reply size={14} />
      </button>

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
              ref={moreButtonRef}
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-label="More actions"
              className={btn}
            >
              <MoreHorizontal size={14} />
            </button>
            {moreOpen &&
              moreCoords &&
              createPortal(
                <>
                  <button
                    type="button"
                    aria-hidden
                    tabIndex={-1}
                    className="fixed inset-0 z-[70] cursor-default"
                    onClick={() => setMoreOpen(false)}
                  />
                  <div
                    className="fixed z-[71] min-w-[8rem] rounded-xl border border-accent-soft bg-surface py-1 shadow-[var(--shadow-lift)]"
                    style={{ bottom: moreCoords.bottom, left: moreCoords.left }}
                  >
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
                </>,
                document.body,
              )}
          </div>
        </>
      )}
    </div>
  );
}
