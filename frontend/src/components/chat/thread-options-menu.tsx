"use client";

import { useEffect, useRef, useState } from "react";
import {
  Flag,
  HeartHandshake,
  MoreVertical,
  ShieldCheck,
  ShieldX,
  User,
  Video,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";

const REPORT_REASONS: { value: string; label: string }[] = [
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "spam", label: "Spam" },
  { value: "scam", label: "Scam or fraud" },
  { value: "fake_profile", label: "Fake profile" },
  { value: "underage", label: "Underage user" },
  { value: "other", label: "Something else" },
];

export type BlockStatus = {
  blocked_by_me: boolean;
  has_blocked_me: boolean;
};

export function ThreadOptionsMenu({
  userId,
  userName,
  conversationId,
  blockStatus,
  showCloseKindly = false,
  showVideoChat = false,
  onViewProfile,
  onVideoChat,
  onCloseKindly,
  onBlocked,
  onUnblocked,
  onBlockStatusChange,
}: {
  userId: number;
  userName: string;
  conversationId?: number;
  blockStatus?: BlockStatus | null;
  showCloseKindly?: boolean;
  showVideoChat?: boolean;
  onViewProfile?: () => void;
  onVideoChat?: () => void;
  onCloseKindly?: () => void;
  onBlocked?: () => void;
  onUnblocked?: () => void;
  onBlockStatusChange?: (status: BlockStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0].value);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [localBlockStatus, setLocalBlockStatus] = useState<BlockStatus | null>(
    blockStatus ?? null,
  );
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalBlockStatus(blockStatus ?? null);
  }, [blockStatus]);

  useEffect(() => {
    if (blockStatus != null) return;

    let active = true;
    api
      .getBlockStatus(userId)
      .then((status) => {
        if (active) {
          setLocalBlockStatus(status);
          onBlockStatusChange?.(status);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [userId, blockStatus, onBlockStatusChange]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setReporting(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function closeAnd(fn?: () => void) {
    setOpen(false);
    fn?.();
  }

  function applyBlockStatus(status: BlockStatus) {
    setLocalBlockStatus(status);
    onBlockStatusChange?.(status);
  }

  async function handleBlock() {
    if (!confirm(`Block ${userName}? You will no longer see or hear from each other.`)) return;
    setBusy(true);
    setError(null);
    try {
      await api.blockUser(userId);
      const status = { blocked_by_me: true, has_blocked_me: false };
      applyBlockStatus(status);
      setDone("Blocked");
      onBlocked?.();
      setOpen(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not block user");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnblock() {
    if (!confirm(`Unblock ${userName}? You will be able to message each other again.`)) return;
    setBusy(true);
    setError(null);
    try {
      await api.unblockUser(userId);
      const status = { blocked_by_me: false, has_blocked_me: localBlockStatus?.has_blocked_me ?? false };
      applyBlockStatus(status);
      setDone("Unblocked");
      onUnblocked?.();
      setOpen(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not unblock user");
    } finally {
      setBusy(false);
    }
  }

  async function handleReport() {
    setBusy(true);
    setError(null);
    try {
      await api.reportUser({
        user_id: userId,
        reason,
        details: details.trim() || undefined,
        conversation_id: conversationId,
      });
      applyBlockStatus({ blocked_by_me: true, has_blocked_me: false });
      setDone("Report submitted");
      onBlocked?.();
      setOpen(false);
      setReporting(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not submit report");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return <span className="text-xs text-ink-muted">{done}</span>;
  }

  const blockedByMe = localBlockStatus?.blocked_by_me ?? false;

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-accent-soft/50 hover:text-ink"
        aria-label="More options"
        aria-expanded={open}
      >
        <MoreVertical size={18} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-accent-soft bg-surface/98 p-2 shadow-[var(--shadow-lift)] backdrop-blur-md">
          {!reporting ? (
            <>
              {onViewProfile && (
                <button
                  type="button"
                  onClick={() => closeAnd(onViewProfile)}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-accent-soft/40"
                >
                  <User size={15} className="text-ink-muted" />
                  View profile
                </button>
              )}
              {showVideoChat && onVideoChat && !blockedByMe && (
                <button
                  type="button"
                  onClick={() => closeAnd(onVideoChat)}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-accent-soft/40"
                >
                  <Video size={15} className="text-ink-muted" />
                  Video chat
                </button>
              )}
              {showCloseKindly && onCloseKindly && (
                <button
                  type="button"
                  onClick={() => closeAnd(onCloseKindly)}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-accent-soft/40"
                >
                  <HeartHandshake size={15} className="text-ink-muted" />
                  Close kindly
                </button>
              )}
              {!blockedByMe && (
                <button
                  type="button"
                  onClick={() => setReporting(true)}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-accent-soft/40"
                >
                  <Flag size={15} className="text-ink-muted" />
                  Report {userName}
                </button>
              )}
              {blockedByMe ? (
                <button
                  type="button"
                  onClick={handleUnblock}
                  disabled={busy}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-accent-soft/40"
                >
                  <ShieldCheck size={15} className="text-sage" />
                  Unblock {userName}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBlock}
                  disabled={busy}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-danger hover:bg-danger/10"
                >
                  <ShieldX size={15} />
                  Block {userName}
                </button>
              )}
              {error && <p className="px-3 py-1 text-xs text-danger">{error}</p>}
            </>
          ) : (
            <div className="p-1">
              <p className="px-2 py-1 text-xs font-medium text-ink">Report {userName}</p>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-2 w-full rounded-xl border border-accent-soft bg-canvas px-3 py-2 text-sm outline-none focus:border-accent"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Add details (optional)"
                rows={3}
                className="mt-2 w-full resize-none rounded-xl border border-accent-soft bg-canvas px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <p className="mt-1 px-1 text-[11px] text-ink-muted">
                Reporting also blocks this person.
              </p>
              {error && <p className="px-1 py-1 text-xs text-danger">{error}</p>}
              <div className="mt-2 flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setReporting(false)}
                  disabled={busy}
                >
                  Cancel
                </Button>
                <Button size="sm" className="flex-1" onClick={handleReport} disabled={busy}>
                  {busy ? "Submitting…" : "Submit"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
