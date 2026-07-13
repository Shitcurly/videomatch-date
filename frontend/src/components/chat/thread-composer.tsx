"use client";

import { useCallback, useRef, useState } from "react";
import { Send, Smile, X } from "lucide-react";
import { ComposerAttachMenu } from "@/components/chat/composer-attach-menu";
import {
  ExpressionPanel,
  type ExpressionTab,
} from "@/components/chat/expression-panel";
import {
  buildSendBodyFromEditor,
  RichTextEditor,
  type RichTextEditorHandle,
} from "@/components/chat/rich-text-editor";
import { VoiceRecorder } from "@/components/chat/voice-recorder";
import type { GifContent } from "@/lib/chat-content";
import type { Message } from "@/lib/api";
import { cn } from "@/lib/utils";

type ThreadComposerProps = {
  body: string;
  onBodyChange: (value: string) => void;
  onTyping: () => void;
  onSend: () => void;
  onSendRich?: (html: string, plain: string) => void;
  onSendGif?: (gif: GifContent) => void;
  onUpload: (file: File) => void;
  onVideoChat: () => void;
  replyingTo: Message | null;
  onCancelReply: () => void;
  otherUserName?: string;
  sending: boolean;
  uploading: boolean;
  error: string | null;
};

export function ThreadComposer({
  body,
  onBodyChange,
  onTyping,
  onSend,
  onSendRich,
  onSendGif,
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
  const expressAnchorRef = useRef<HTMLButtonElement>(null);
  const editorRef = useRef<RichTextEditorHandle>(null);
  const [voiceMode, setVoiceMode] = useState(false);
  const [plain, setPlain] = useState("");
  const [expressionOpen, setExpressionOpen] = useState(false);
  const [expressionTab, setExpressionTab] = useState<ExpressionTab>("emoji");
  const [showFormat, setShowFormat] = useState(false);

  const replyLabel = replyingTo?.is_mine
    ? "yourself"
    : otherUserName ?? "them";

  const handleSubmit = useCallback(() => {
    if (sending || uploading) return;
    const built = buildSendBodyFromEditor(body, plain);
    if (!built.body.trim() && built.type === "text") return;
    if (built.type === "rich_text" && onSendRich) {
      onSendRich(built.body, plain);
      return;
    }
    onSend();
  }, [body, plain, sending, uploading, onSend, onSendRich]);

  function openExpressions(tab: ExpressionTab) {
    setExpressionTab(tab);
    setExpressionOpen(true);
  }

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
                      : replyingTo.type === "gif"
                        ? "GIF"
                        : replyingTo.type === "sticker"
                          ? "Sticker"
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
          className="flex items-end gap-2 p-3 sm:p-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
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

          <div className="relative min-w-0 flex-1 self-end overflow-hidden rounded-xl border border-accent-soft bg-canvas transition-colors duration-150 ease-out focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/40">
            <div className="flex items-center gap-1 border-b border-accent-soft/50 px-2 py-1">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowFormat((v) => !v)}
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-accent-soft/40 hover:text-ink",
                  showFormat && "bg-accent-soft/50 text-ink",
                )}
                aria-pressed={showFormat}
                title="Formatting"
              >
                Aa
              </button>
              <button
                type="button"
                ref={expressAnchorRef}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => openExpressions("emoji")}
                className="rounded-md px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-accent-soft/40 hover:text-ink"
                title="Emoji & GIFs"
              >
                <Smile size={14} className="inline" /> Express
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => openExpressions("gifs")}
                className="rounded-md px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-accent-soft/40 hover:text-ink"
                title="GIFs"
              >
                GIF
              </button>
            </div>

            <RichTextEditor
              ref={editorRef}
              valueHtml={body}
              onChangeHtml={(html, nextPlain) => {
                onBodyChange(html);
                setPlain(nextPlain);
              }}
              onTyping={onTyping}
              onSubmit={handleSubmit}
              placeholder={uploading ? "Sending…" : "Message…"}
              disabled={sending || uploading}
              showToolbar={showFormat}
            />
          </div>

          <button
            type="submit"
            disabled={sending || uploading || !plain.trim()}
            aria-label="Send message"
            title="Send (Enter)"
            className="inline-flex h-11 w-11 shrink-0 self-end items-center justify-center rounded-full bg-accent text-[var(--accent-fg,#1a1614)] shadow-[var(--shadow-accent)] transition-all duration-150 ease-out hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </form>
        <p className="sr-only">
          Press Enter to send. Press Shift+Enter for a new line. Use the
          formatting toolbar for bold, italic, lists, and links.
        </p>
      </div>

      <ExpressionPanel
        open={expressionOpen}
        initialTab={expressionTab}
        anchorRef={expressAnchorRef}
        onClose={() => setExpressionOpen(false)}
        onEmoji={(emoji) => {
          editorRef.current?.insertEmoji(emoji);
        }}
        onGif={(gif) => onSendGif?.(gif)}
      />
    </>
  );
}
