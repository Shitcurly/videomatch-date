"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Link2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DailyVideoCallButton } from "@/components/chat/daily-video-call-button";
import { api, ApiError, type MeetLink } from "@/lib/api";
import { cn } from "@/lib/utils";

const EXPIRE_OPTIONS = [
  { value: "60", label: "Expires in 1 hour" },
  { value: "240", label: "Expires in 4 hours" },
  { value: "1440", label: "Expires in 24 hours" },
  { value: "10080", label: "Expires in 7 days" },
];

type MeetLinkPanelProps = {
  conversationId: number;
  disabled?: boolean;
  onShared?: () => void;
  /** When true, omit outer card chrome (used inside drawers / rails). */
  embedded?: boolean;
};

export function MeetLinkPanel({
  conversationId,
  disabled,
  onShared,
  embedded = false,
}: MeetLinkPanelProps) {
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
      setError(
        "Enter a Google Meet code (abc-defg-hij) or paste a full meet.google.com URL.",
      );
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
    <div
      className={cn(
        embedded
          ? "space-y-4"
          : "rounded-2xl border border-accent-soft bg-canvas/60 p-4",
      )}
    >
      <div>
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <Video size={16} className="shrink-0 text-accent" />
          Google Meet
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          Create a meeting at{" "}
          <a
            href="https://meet.google.com/new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-accent hover:underline"
          >
            meet.google.com/new
            <ExternalLink size={12} className="shrink-0" aria-hidden />
          </a>
          , then paste the code or link below to share it in this chat.
        </p>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Link2
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            value={meetingCode}
            onChange={(e) => setMeetingCode(e.target.value)}
            placeholder="abc-defg-hij or full Meet URL"
            disabled={disabled || busy}
            className="w-full rounded-xl border border-accent-soft bg-input py-2.5 pl-9 pr-3 text-sm outline-none focus:border-accent"
          />
        </div>

        <div
          className={cn(
            "flex min-w-0 flex-col gap-2",
            !embedded && "sm:flex-row sm:items-center",
          )}
        >
          <Select
            size="sm"
            value={expiresIn}
            onChange={setExpiresIn}
            options={EXPIRE_OPTIONS}
            disabled={disabled || busy}
            className="min-w-0 w-full flex-1"
            aria-label="Link expires in"
          />
          <Button
            className={cn(
              "min-h-11 w-full shrink-0",
              !embedded && "sm:w-auto",
            )}
            disabled={disabled || busy}
            onClick={() => void shareLink()}
          >
            {busy ? "Sharing…" : embedded ? "Share" : "Share in chat"}
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      {links.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
            Active links
          </p>
          <ul className="space-y-2">
            {links.map((link) => (
              <li
                key={link.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-accent-soft/80 bg-surface px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-ink">
                    {link.meeting_code ??
                      (link.provider === "daily" ? "Private Daily room" : "Google Meet")}
                  </p>
                  <p className="mt-0.5 text-ink-muted">
                    {link.is_mine ? "Shared by you" : "Shared with you"}
                    {link.expires_at &&
                      ` · expires ${new Date(link.expires_at).toLocaleString()}`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {link.provider === "daily" ? (
                    <DailyVideoCallButton link={link} label="Join" />
                  ) : (
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      Join <ExternalLink size={11} />
                    </a>
                  )}
                  {link.is_mine && (
                    <button
                      type="button"
                      onClick={() => void revokeLink(link.id)}
                      className="text-ink-muted hover:text-danger"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
