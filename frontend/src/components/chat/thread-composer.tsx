"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Smile, X } from "lucide-react";
import { ComposerAttachMenu } from "@/components/chat/composer-attach-menu";
import { EmojiPickerPopover } from "@/components/chat/emoji-picker-popover";
import {
  applyEmojiAutocomplete,
  detectEmojiQuery,
  EmojiAutocomplete,
} from "@/components/chat/emoji-autocomplete";
import { VoiceRecorder } from "@/components/chat/voice-recorder";
import { searchEmojiShortcodes } from "@/lib/emoji-search";
import { Button } from "@/components/ui/button";
import type { Message } from "@/lib/api";

type ThreadComposerProps = {
  body: string;
  onBodyChange: (value: string) => void;
  onTyping: () => void;
  onSend: () => void;
  onUpload: (file: File) => void;
  onVideoChat: () => void;
  replyingTo: Message | null;
  onCancelReply: () => void;
  otherUserName?: string;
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
  onUpload,
  onVideoChat,
  replyingTo,
  onCancelReply,
  otherUserName,
  sending,
  uploading,
  error,
}: ThreadComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [voiceMode, setVoiceMode] = useState(false);
  const [caret, setCaret] = useState(0);
  const [emojiOpen, setEmojiOpen] = useState(false);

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

  useEffect(() => {
    if (replyingTo) {
      textareaRef.current?.focus();
    }
  }, [replyingTo]);

  const applyEmojiPick = useCallback(
    (native: string, start: number, end: number) => {
      const { value, caret: nextCaret } = applyEmojiAutocomplete(
        body,
        native,
        start,
        end,
      );
      onBodyChange(value);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
        setCaret(nextCaret);
      });
    },
    [body, onBodyChange],
  );

  const insertEmoji = useCallback(
    (emoji: string) => {
      const el = textareaRef.current;
      const start = el?.selectionStart ?? body.length;
      const end = el?.selectionEnd ?? body.length;
      const next = body.slice(0, start) + emoji + body.slice(end);
      onBodyChange(next);
      const nextCaret = start + emoji.length;
      requestAnimationFrame(() => {
        if (!el) return;
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
        setCaret(nextCaret);
      });
      setEmojiOpen(false);
    },
    [body, onBodyChange],
  );

  const replyLabel = replyingTo?.is_mine
    ? "yourself"
    : otherUserName ?? "them";

  return (
    <>
      {error && (
        <p className="px-4 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="border-t border-accent-soft">
        {replyingTo && (
          <div className="flex items-center gap-2 px-4 pt-3">
            <div className="min-w-0 flex-1 border-l-2 border-accent pl-2">
              <p className="text-[11px] font-medium text-accent">
                Replying to {replyLabel}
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
              title="Cancel reply"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors duration-150 ease-out hover:bg-accent-soft/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {voiceMode && (
          <div className="flex items-center justify-between gap-2 px-4 pt-3">
            <p className="text-xs text-ink-muted">
              Tap mic to record a voice message
            </p>
            <VoiceRecorder
              onRecorded={(file) => {
                onUpload(file);
                setVoiceMode(false);
              }}
              disabled={uploading || sending}
            />
            <button
              type="button"
              onClick={() => setVoiceMode(false)}
              className="text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        )}

        <form
          className="flex items-end gap-1.5 p-3 sm:gap-2 sm:p-4"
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
          <ComposerAttachMenu
            disabled={uploading || sending}
            onPickPhoto={() => fileInputRef.current?.click()}
            onStartVoice={() => setVoiceMode(true)}
            onVideoChat={onVideoChat}
          />
          <div className="relative min-w-0 flex-1">
            <EmojiAutocomplete
              text={body}
              caret={caret}
              onPick={applyEmojiPick}
            />
            <textarea
              ref={textareaRef}
              value={body}
              rows={1}
              onChange={(e) => {
                onBodyChange(e.target.value);
                setCaret(e.target.selectionStart);
                onTyping();
                resizeTextarea();
              }}
              onSelect={(e) => {
                setCaret(e.currentTarget.selectionStart);
              }}
              onKeyDown={(e) => {
                const el = e.currentTarget;
                const pos = el.selectionStart;
                const detected = detectEmojiQuery(body, pos);
                const suggestions = detected
                  ? searchEmojiShortcodes(detected.query)
                  : [];

                if (suggestions.length > 0 && detected) {
                  if (e.key === "Tab") {
                    e.preventDefault();
                    applyEmojiPick(
                      suggestions[0].native,
                      detected.start,
                      pos,
                    );
                    return;
                  }
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    applyEmojiPick(
                      suggestions[0].native,
                      detected.start,
                      pos,
                    );
                    return;
                  }
                }

                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onSend();
                }
              }}
              placeholder={uploading ? "Sending…" : "Message…"}
              aria-label="Message"
              className="max-h-[8.5rem] min-h-[2.75rem] w-full resize-none rounded-xl border border-accent-soft bg-canvas px-4 py-2.5 pr-11 text-sm leading-relaxed outline-none transition-colors duration-150 ease-out focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/40"
            />
            <div className="absolute right-1.5 bottom-1.5">
              <button
                type="button"
                onClick={() => setEmojiOpen((v) => !v)}
                aria-label="Insert emoji"
                title="Emoji"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors duration-150 ease-out hover:bg-accent-soft/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Smile size={18} />
              </button>
              <EmojiPickerPopover
                open={emojiOpen}
                onClose={() => setEmojiOpen(false)}
                onSelect={insertEmoji}
                align="end"
              />
            </div>
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={sending || uploading || !body.trim()}
            className="h-11 gap-1 px-3"
            aria-label="Send message"
            title="Send (Enter)"
          >
            <Send size={16} />
          </Button>
        </form>
        <p className="sr-only">
          Press Enter to send. Press Shift+Enter for a new line.
        </p>
      </div>
    </>
  );
}
