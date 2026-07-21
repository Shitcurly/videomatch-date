"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import data from "@emoji-mart/data";
import { Copy, Pencil, Reply, SmilePlus, Trash2 } from "lucide-react";
import type { Message } from "@/lib/api";
import { recordRecentEmoji } from "@/lib/emoji-storage";
import { canDeleteMessage, canEditMessage } from "@/lib/message-actions";
import { plainMessagePreview } from "@/lib/message-preview";
import { useEmojiMartScrollbarFix } from "@/hooks/use-emoji-mart-scrollbar-fix";

const Picker = dynamic(() => import("@emoji-mart/react"), { ssr: false });

function messageCopyText(message: Message): string {
  if (message.deleted_at) return "";
  if (message.type === "image") return message.body || "Photo";
  if (message.type === "voice") return message.body || "Voice message";
  return plainMessagePreview(message.body);
}

export function MessageActionSheet({
  message,
  onClose,
  onReply,
  onReact,
  onEdit,
  onDelete,
}: {
  message: Message;
  onClose: () => void;
  onReply: () => void;
  onReact: (emoji: string) => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const [showPicker, setShowPicker] = useState(false);
  const pickerShellRef = useRef<HTMLDivElement>(null);
  useEmojiMartScrollbarFix(pickerShellRef, showPicker);
  const theme =
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "dark"
      : "light";

  const showEdit = canEditMessage(message) && onEdit;
  const showDelete = canDeleteMessage(message) && onDelete;

  async function copyMessage() {
    const text = messageCopyText(message);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard unavailable.
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--overlay-ink)]"
        aria-label="Close actions"
        onClick={onClose}
      />
      <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-surface p-4 shadow-[var(--shadow-lift)]">
        <div className="flex flex-wrap justify-center gap-4">
          <button
            type="button"
            onClick={() => setShowPicker((v) => !v)}
            className="flex flex-col items-center gap-1 rounded-xl px-4 py-3 text-sm text-ink hover:bg-accent-soft/40"
          >
            <SmilePlus size={20} />
            React
          </button>
          <button
            type="button"
            onClick={() => {
              onReply();
              onClose();
            }}
            className="flex flex-col items-center gap-1 rounded-xl px-4 py-3 text-sm text-ink hover:bg-accent-soft/40"
          >
            <Reply size={20} />
            Reply
          </button>
          {showEdit && (
            <button
              type="button"
              onClick={() => {
                onEdit();
                onClose();
              }}
              className="flex flex-col items-center gap-1 rounded-xl px-4 py-3 text-sm text-ink hover:bg-accent-soft/40"
            >
              <Pencil size={20} />
              Edit
            </button>
          )}
          {showDelete && (
            <button
              type="button"
              onClick={() => {
                if (confirm("Delete this message?")) {
                  onDelete();
                  onClose();
                }
              }}
              className="flex flex-col items-center gap-1 rounded-xl px-4 py-3 text-sm text-danger hover:bg-danger/10"
            >
              <Trash2 size={20} />
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={() => void copyMessage()}
            className="flex flex-col items-center gap-1 rounded-xl px-4 py-3 text-sm text-ink hover:bg-accent-soft/40"
          >
            <Copy size={20} />
            Copy
          </button>
        </div>

        {showPicker && (
          <div
            ref={pickerShellRef}
            className="mt-4 overflow-hidden rounded-2xl border border-accent-soft"
          >
            <Picker
              data={data}
              theme={theme}
              dynamicWidth
              onEmojiSelect={(emoji: { native: string }) => {
                onReact(emoji.native);
                recordRecentEmoji(emoji.native);
                onClose();
              }}
              previewPosition="none"
              skinTonePosition="search"
            />
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl py-2.5 text-sm text-ink-muted hover:bg-accent-soft/30"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
