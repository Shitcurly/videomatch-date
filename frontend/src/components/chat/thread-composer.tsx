"use client";

import { useCallback, useEffect, useRef } from "react";
import { ImagePlus, Send, Sparkles, X } from "lucide-react";
import { VoiceRecorder } from "@/components/chat/voice-recorder";
import { Button } from "@/components/ui/button";
import type { Message } from "@/lib/api";

type ThreadComposerProps = {
  body: string;
  onBodyChange: (value: string) => void;
  onTyping: () => void;
  onSend: () => void;
  onSendStarter: (text: string) => void;
  onUpload: (file: File) => void;
  replyingTo: Message | null;
  onCancelReply: () => void;
  otherUserName?: string;
  starters: string[];
  suggestions: string[];
  hasDraft: boolean;
  messageCount: number;
  sending: boolean;
  uploading: boolean;
  error: string | null;
};

const MAX_LINES = 6;
const LINE_HEIGHT_PX = 22;

export function ThreadComposer({
  body,
  onBodyChange,
  onTyping,
  onSend,
  onSendStarter,
  onUpload,
  replyingTo,
  onCancelReply,
  otherUserName,
  starters,
  suggestions,
  hasDraft,
  messageCount,
  sending,
  uploading,
  error,
}: ThreadComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = LINE_HEIGHT_PX * MAX_LINES + 20;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, []);

  useEffect(() => {
    resizeTextarea();
  }, [body, resizeTextarea]);

  return (
    <>
      {starters.length > 0 && messageCount <= 2 && (
        <div className="border-t border-accent-soft px-4 py-3">
          <p className="mb-2 flex items-center gap-1 text-xs text-ink-muted">
            <Sparkles size={12} />
            Conversation starters
          </p>
          <div className="flex flex-wrap gap-2">
            {starters.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSendStarter(s)}
                className="rounded-full bg-accent-soft/60 px-3 py-1 text-xs text-ink hover:bg-accent-soft"
              >
                {s.length > 48 ? `${s.slice(0, 48)}…` : s}
              </button>
            ))}
          </div>
        </div>
      )}

      {suggestions.length > 0 && messageCount > 2 && !body.trim() && (
        <div className="border-t border-accent-soft px-4 py-3">
          <p className="mb-2 flex items-center gap-1 text-xs text-ink-muted">
            <Sparkles size={12} />
            Smart replies
          </p>
          <div className="flex flex-col gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onBodyChange(s)}
                className="rounded-xl border border-accent-soft bg-canvas px-3 py-2 text-left text-xs text-ink hover:border-accent hover:bg-accent-soft/30"
              >
                {s.length > 72 ? `${s.slice(0, 72)}…` : s}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="px-4 text-sm text-danger">{error}</p>}

      <div className="border-t border-accent-soft">
        {replyingTo && (
          <div className="flex items-center gap-2 px-4 pt-3">
            <div className="min-w-0 flex-1 border-l-2 border-accent pl-2">
              <p className="text-[11px] font-medium text-accent">
                Replying to {replyingTo.is_mine ? "yourself" : otherUserName}
              </p>
              <p className="line-clamp-1 text-xs text-ink-muted">
                {replyingTo.reply_to?.preview ??
                  (replyingTo.type === "image"
                    ? "📷 Photo"
                    : replyingTo.type === "voice"
                      ? "🎤 Voice message"
                      : replyingTo.body)}
              </p>
            </div>
            <button
              type="button"
              onClick={onCancelReply}
              aria-label="Cancel reply"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-accent-soft/40 hover:text-ink"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <form
          className="flex items-end gap-2 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp,audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || sending}
            aria-label="Attach image or file"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent-soft text-ink-muted transition-colors hover:bg-accent-soft/40 hover:text-ink disabled:opacity-50"
          >
            <ImagePlus size={18} />
          </button>
          <VoiceRecorder
            onRecorded={onUpload}
            disabled={uploading || sending}
          />
          <textarea
            ref={textareaRef}
            value={body}
            rows={1}
            onChange={(e) => {
              onBodyChange(e.target.value);
              onTyping();
              resizeTextarea();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            placeholder={
              uploading
                ? "Sending…"
                : hasDraft
                  ? "Draft restored — edit and send"
                  : "Write something thoughtful…"
            }
            className="max-h-[8.5rem] min-h-[2.75rem] flex-1 resize-none rounded-xl border border-accent-soft bg-canvas px-4 py-2.5 text-sm leading-relaxed outline-none focus:border-accent"
          />
          <Button
            type="submit"
            size="sm"
            disabled={sending || uploading || !body.trim()}
            className="h-11 gap-1 px-3"
            aria-label="Send message"
          >
            <Send size={16} />
          </Button>
        </form>
      </div>
    </>
  );
}
