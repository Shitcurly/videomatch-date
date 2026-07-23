"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  buildSendBodyFromEditor,
  RichTextEditor,
} from "@/components/chat/rich-text-editor";
import { htmlToPlainText } from "@/lib/sanitize-chat-html";

export function MessageEditForm({
  initialBody,
  messageType = "text",
  saving,
  onSave,
  onCancel,
}: {
  initialBody: string;
  messageType?: string;
  saving?: boolean;
  onSave: (body: string) => void;
  onCancel: () => void;
}) {
  const isRich = messageType === "rich_text";
  const [draftHtml, setDraftHtml] = useState(isRich ? initialBody : "");
  const [draftPlain, setDraftPlain] = useState(
    () => htmlToPlainText(initialBody) || initialBody,
  );

  function handleSave() {
    if (isRich) {
      const built = buildSendBodyFromEditor(draftHtml, draftPlain);
      if (!built.body.trim()) return;
      // Keep rich_text edits as HTML so formatting survives save.
      onSave(built.type === "rich_text" ? built.body : `<p>${escapeHtml(built.body)}</p>`);
      return;
    }
    const plain = draftPlain.trim();
    if (!plain) return;
    onSave(plain);
  }

  const canSave = isRich
    ? draftPlain.trim().length > 0
    : draftPlain.trim().length > 0;

  return (
    <div className="min-w-0 max-w-[min(85%,42rem)] rounded-2xl border border-accent bg-accent/10 p-3">
      {isRich ? (
        <div className="overflow-hidden rounded-xl border border-accent-soft bg-canvas">
          <RichTextEditor
            valueHtml={draftHtml}
            onChangeHtml={(html, plain) => {
              setDraftHtml(html);
              setDraftPlain(plain);
            }}
            placeholder="Edit message…"
            disabled={saving}
            showToolbar
            className="w-full"
          />
        </div>
      ) : (
        <textarea
          value={draftPlain}
          onChange={(e) => setDraftPlain(e.target.value)}
          rows={3}
          className="w-full resize-none rounded-xl border border-accent-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
          autoFocus
        />
      )}
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={saving || !canSave}
          onClick={handleSave}
        >
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
