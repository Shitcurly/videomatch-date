"use client";

import { useEffect, useState } from "react";
import { Clock, Link2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, ApiError, type MeetLink } from "@/lib/api";

type MeetLinkPanelProps = {
  conversationId: number;
  disabled?: boolean;
  onShared?: () => void;
};

export function MeetLinkPanel({ conversationId, disabled, onShared }: MeetLinkPanelProps) {
  const [links, setLinks] = useState<MeetLink[]>([]);
  const [meetingCode, setMeetingCode] = useState("");
  const [expiresIn, setExpiresIn] = useState("1440");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getMeetLinks(conversationId).then((r) => setLinks(r.data)).catch(() => {});
  }, [conversationId]);

  async function shareLink() {
    const code = meetingCode.trim();
    if (!code) {
      setError("Enter a Google Meet code (abc-defg-hij) or paste a full meet.google.com URL.");
      return;
    }

    setBusy(true);
    setError(null);

    const payload = code.includes("meet.google.com")
      ? { url: code, expires_in_minutes: Number(expiresIn) }
      : { meeting_code: code, expires_in_minutes: Number(expiresIn) };

    try {
      await api.createMeetLink(conversationId, payload);
      setMeetingCode("");
      const refreshed = await api.getMeetLinks(conversationId);
      setLinks(refreshed.data);
      onShared?.();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not share Meet link.");
    } finally {
      setBusy(false);
    }
  }

  async function revokeLink(linkId: number) {
    try {
      await api.revokeMeetLink(conversationId, linkId);
      setLinks((prev) => prev.filter((l) => l.id !== linkId));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not revoke link.");
    }
  }

  return (
    <div className="rounded-2xl border border-accent-soft bg-canvas/60 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-ink">
        <Video size={16} className="text-accent" />
        Video chat via Google Meet
      </div>
      <p className="mt-1 text-xs text-ink-muted">
        Available after mutual interest. Create a Meet at{" "}
        <a
          href="https://meet.google.com/new"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          meet.google.com/new
        </a>
        , then share the link here.
      </p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Link2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            value={meetingCode}
            onChange={(e) => setMeetingCode(e.target.value)}
            placeholder="abc-defg-hij or full Meet URL"
            disabled={disabled || busy}
            className="w-full rounded-xl border border-accent-soft bg-surface py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
          />
        </div>
        <div className="flex items-center gap-2">
          <Clock size={14} className="text-ink-muted shrink-0" />
          <select
            value={expiresIn}
            onChange={(e) => setExpiresIn(e.target.value)}
            disabled={disabled || busy}
            className="rounded-xl border border-accent-soft bg-surface px-3 py-2 text-sm"
          >
            <option value="60">1 hour</option>
            <option value="240">4 hours</option>
            <option value="1440">24 hours</option>
            <option value="10080">7 days</option>
          </select>
          <Button size="sm" disabled={disabled || busy} onClick={shareLink}>
            {busy ? "Sharing…" : "Share"}
          </Button>
        </div>
      </div>

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}

      {links.length > 0 && (
        <ul className="mt-4 space-y-2">
          {links.map((link) => (
            <li
              key={link.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-accent-soft/80 bg-surface px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-mono text-ink">{link.meeting_code}</p>
                <p className="text-ink-muted">
                  {link.is_mine ? "Shared by you" : "Shared with you"}
                  {link.expires_at &&
                    ` · expires ${new Date(link.expires_at).toLocaleString()}`}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline"
                >
                  Join
                </a>
                {link.is_mine && (
                  <button
                    type="button"
                    onClick={() => revokeLink(link.id)}
                    className="text-ink-muted hover:text-danger"
                  >
                    Revoke
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
