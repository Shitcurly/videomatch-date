"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function MessageEditForm({
  initialBody,
  saving,
  onSave,
  onCancel,
}: {
  initialBody: string;
  saving?: boolean;
  onSave: (body: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initialBody);

  return (
    <div className="min-w-0 max-w-[min(85%,42rem)] rounded-2xl border border-accent bg-accent/10 p-3">
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={3}
        className="w-full resize-none rounded-xl border border-accent-soft bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
        autoFocus
      />
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={saving || !draft.trim()}
          onClick={() => onSave(draft.trim())}
        >
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}
