"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, MoreHorizontal, Pencil, Reply, SmilePlus, Trash2 } from "lucide-react";
import { EmojiPickerPopover } from "@/components/chat/emoji-picker-popover";
import type { Message } from "@/lib/api";
import { canDeleteMessage, canEditMessage } from "@/lib/message-actions";
import { plainMessagePreview } from "@/lib/message-preview";
import { cn } from "@/lib/utils";

function messageCopyText(message: Message): string {
  if (message.deleted_at) return "";
  if (message.type === "image") return message.body || "Photo";
  if (message.type === "voice") return message.body || "Voice message";
  if (message.type === "meet_link") return message.body || "Video call";
  return plainMessagePreview(message.body);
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
                    {canEditMessage(message) && onEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreOpen(false);
                          onEdit();
                        }}
                        className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-accent-soft/40"
                      >
                        Edit
                      </button>
                    )}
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

/**
 * Positions a MessageActionBar beside an arbitrary anchor element (a message
 * row), measuring both the anchor and the bar's own rendered size and
 * clamping into the viewport — same technique as the "more" submenu above.
 * A pure-CSS anchor (right-full/left-full off a `relative` ancestor) can't do
 * this: it has no idea how wide the bar is or how much room is actually free
 * beside a given bubble, so it clips whenever a bubble runs wide or sits near
 * a screen edge. Portaling to document.body also escapes the message list's
 * own overflow/scroll clipping.
 */
export function FloatingMessageActionBar({
  getAnchor,
  visible,
  message,
  closed,
  onReply,
  onReact,
  onEdit,
  onDelete,
  onMore,
  compact,
}: {
  /** Called fresh on every reposition — never cache the returned element. */
  getAnchor: () => HTMLElement | null;
  visible: boolean;
  message: Message;
  closed: boolean;
  onReply: () => void;
  onReact: (emoji: string) => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMore?: () => void;
  compact?: boolean;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!visible) {
      setPos(null);
      return;
    }

    let retryFrame = 0;

    function place(retriesLeft = 3) {
      const anchor = getAnchor();
      const bar = barRef.current;
      // The anchor can be transiently missing right as `visible` flips true —
      // the row's own ref detaches and reattaches around the same render this
      // effect fires in (seemingly a remount tied to the parent's hover-state
      // update, not something this effect controls) — so a single miss isn't
      // necessarily the anchor being gone for good. Retry a couple of frames
      // before giving up, rather than leaving the bar stuck off-screen.
      if (!anchor || !bar) {
        if (retriesLeft > 0) {
          retryFrame = requestAnimationFrame(() => place(retriesLeft - 1));
        }
        return;
      }
      // Measure the bubble itself, not the whole row. The row's intrinsic width
      // is inflated to its max-width cap by long unbreakable content (a max-content
      // sizing quirk — a percentage max-width on the bubble is ignored during that
      // calc), so it can be much wider than the bubble and leaves an empty gutter on
      // the far side. Anchoring to that gutter floats the bar off in blank space; the
      // bubble is reliably the row's last element child (avatar is first; the bar is
      // portaled out; reactions render outside the row).
      const bubble = (anchor.lastElementChild as HTMLElement | null) ?? anchor;
      const anchorRect = bubble.getBoundingClientRect();
      const barRect = bar.getBoundingClientRect();
      const margin = 8;
      const idealLeft = message.is_mine
        ? anchorRect.left - barRect.width - margin
        : anchorRect.right + margin;
      const left = Math.max(
        8,
        Math.min(idealLeft, window.innerWidth - barRect.width - 8),
      );
      const idealTop = anchorRect.top + anchorRect.height / 2 - barRect.height / 2;
      const top = Math.max(
        8,
        Math.min(idealTop, window.innerHeight - barRect.height - 8),
      );
      setPos({ top, left });
    }

    const replace = () => place();
    place();
    window.addEventListener("resize", replace);
    window.addEventListener("scroll", replace, true);
    return () => {
      cancelAnimationFrame(retryFrame);
      window.removeEventListener("resize", replace);
      window.removeEventListener("scroll", replace, true);
    };
  }, [visible, message.is_mine, getAnchor]);

  if (!visible) return null;

  return createPortal(
    <div
      ref={barRef}
      className="fixed z-20 transition-opacity duration-150 ease-out"
      style={{
        top: pos?.top ?? -9999,
        left: pos?.left ?? -9999,
        opacity: pos ? 1 : 0,
        pointerEvents: pos ? "auto" : "none",
      }}
    >
      <MessageActionBar
        message={message}
        closed={closed}
        compact={compact}
        onMore={onMore}
        onReply={onReply}
        onReact={onReact}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>,
    document.body,
  );
}
