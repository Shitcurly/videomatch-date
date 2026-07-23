"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
} from "react";
import { EditorContent, useEditor, Extension } from "@tiptap/react";
import { InputRule } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { FormattingToolbar } from "@/components/chat/formatting-toolbar";
import { searchEmojiShortcodes } from "@/lib/emoji-search";
import {
  htmlHasFormatting,
  htmlToPlainText,
  isEffectivelyEmptyHtml,
  sanitizeChatHtml,
} from "@/lib/sanitize-chat-html";
import { cn } from "@/lib/utils";

/** Replace complete :shortcode: tokens with emoji (e.g. :fire: → 🔥). */
const EmojiShortcode = Extension.create({
  name: "emojiShortcode",
  addInputRules() {
    return [
      new InputRule({
        find: /:([a-z0-9_+-]+):$/,
        handler: ({ state, range, match }) => {
          const hits = searchEmojiShortcodes(match[1] ?? "", 1);
          const native = hits[0]?.native;
          if (!native) return null;
          const { tr } = state;
          tr.insertText(native, range.from, range.to);
        },
      }),
    ];
  },
});

export type RichTextEditorHandle = {
  insertEmoji: (emoji: string) => void;
  focus: () => void;
};

type RichTextEditorProps = {
  valueHtml: string;
  onChangeHtml: (html: string, plain: string) => void;
  onTyping?: () => void;
  onSubmit?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  showToolbar?: boolean;
};

export const RichTextEditor = forwardRef<
  RichTextEditorHandle,
  RichTextEditorProps
>(function RichTextEditor(
  {
    valueHtml,
    onChangeHtml,
    onTyping,
    onSubmit,
    placeholder = "Message…",
    disabled,
    className,
    showToolbar = true,
  },
  ref,
) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false,
        horizontalRule: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
      }),
      Placeholder.configure({ placeholder }),
      EmojiShortcode,
    ],
    editable: !disabled,
    content: valueHtml || "",
    editorProps: {
      attributes: {
        class:
          "max-h-[8.5rem] min-h-[22px] w-full flex-1 overflow-y-auto bg-transparent px-0 py-0 text-sm leading-[22px] text-ink outline-none",
        "aria-label": "Message",
      },
      handleKeyDown: (view, event) => {
        if (event.key === "Enter" && !event.shiftKey) {
          // Lists / code blocks / quotes need Enter for structure — don't send.
          const { $from } = view.state.selection;
          for (let depth = $from.depth; depth > 0; depth -= 1) {
            const name = $from.node(depth).type.name;
            if (
              name === "bulletList" ||
              name === "orderedList" ||
              name === "listItem" ||
              name === "codeBlock" ||
              name === "blockquote"
            ) {
              return false;
            }
          }
          event.preventDefault();
          onSubmit?.();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      const raw = ed.getHTML();
      const html = sanitizeChatHtml(raw);
      const plain = htmlToPlainText(html);
      // Keep empty lists/code blocks in editor state — clearing them to "" makes
      // the controlled sync wipe the node immediately after toggle.
      const nextHtml =
        isEffectivelyEmptyHtml(html) && !htmlHasFormatting(html) ? "" : html;
      onChangeHtml(nextHtml, plain);
      onTyping?.();
    },
  });

  useImperativeHandle(
    ref,
    () => ({
      insertEmoji(emoji: string) {
        if (!editor || editor.isDestroyed || !emoji) return;
        editor.chain().focus().insertContent(emoji).run();
      },
      focus() {
        if (!editor || editor.isDestroyed) return;
        editor.commands.focus("end");
      },
    }),
    [editor],
  );

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    const next = valueHtml || "";
    if (sanitizeChatHtml(current) !== sanitizeChatHtml(next)) {
      editor.commands.setContent(next || "", { emitUpdate: false });
    }
  }, [valueHtml, editor]);

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);

  return (
    <div className={cn("flex min-w-0 flex-1 flex-col", className)}>
      {showToolbar && <FormattingToolbar editor={editor} />}
      <div
        className={cn(
          "px-3 py-2.5 [&_.tiptap]:outline-none",
          "[&_.tiptap_p]:my-0",
          "[&_.tiptap_p.is-editor-empty:first-child::before]:pointer-events-none",
          "[&_.tiptap_p.is-editor-empty:first-child::before]:float-left",
          "[&_.tiptap_p.is-editor-empty:first-child::before]:h-0",
          "[&_.tiptap_p.is-editor-empty:first-child::before]:text-ink-muted",
          "[&_.tiptap_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]",
          "[&_.tiptap_ul]:my-1 [&_.tiptap_ul]:list-disc [&_.tiptap_ul]:pl-5",
          "[&_.tiptap_ol]:my-1 [&_.tiptap_ol]:list-decimal [&_.tiptap_ol]:pl-5",
          "[&_.tiptap_li]:my-0.5 [&_.tiptap_li_p]:my-0",
          "[&_.tiptap_pre]:my-1.5 [&_.tiptap_pre]:overflow-x-auto [&_.tiptap_pre]:rounded-lg",
          "[&_.tiptap_pre]:bg-ink/5 [&_.tiptap_pre]:px-2.5 [&_.tiptap_pre]:py-2",
          "[&_.tiptap_pre_code]:bg-transparent [&_.tiptap_pre_code]:p-0 [&_.tiptap_pre_code]:text-[0.8125rem]",
          "[&_.tiptap_code]:rounded [&_.tiptap_code]:bg-ink/10 [&_.tiptap_code]:px-1 [&_.tiptap_code]:py-0.5",
          "[&_.tiptap_code]:font-mono [&_.tiptap_code]:text-[0.8125rem]",
          "[&_.tiptap_blockquote]:my-1 [&_.tiptap_blockquote]:border-l-2 [&_.tiptap_blockquote]:border-accent",
          "[&_.tiptap_blockquote]:pl-3 [&_.tiptap_blockquote]:text-ink-muted",
        )}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
});

export function buildSendBodyFromEditor(
  html: string,
  plain: string,
): { type: "text" | "rich_text"; body: string } {
  if (!html || isEffectivelyEmptyHtml(html)) {
    return { type: "text", body: "" };
  }
  if (htmlHasFormatting(html)) {
    return { type: "rich_text", body: sanitizeChatHtml(html) };
  }
  return { type: "text", body: plain || htmlToPlainText(html) };
}
