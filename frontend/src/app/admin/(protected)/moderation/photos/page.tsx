"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  adminApi,
  type MediaReviewHistoryItem,
  type MediaReviewItem,
} from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import { Badge } from "@/components/admin/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { cn } from "@/lib/utils";

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function ReviewHistory({ history }: { history: MediaReviewHistoryItem[] }) {
  if (history.length === 0) return null;

  return (
    <Card className="flex max-h-64 flex-col overflow-hidden">
      <CardHeader className="p-3">
        <CardTitle className="text-sm font-medium text-slate-300">
          Recent decisions
        </CardTitle>
      </CardHeader>
      <div className="flex-1 overflow-y-auto">
        {history.map((h) => (
          <div
            key={h.id}
            className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-2 text-xs"
          >
            <div className="min-w-0">
              <p className="truncate text-slate-300">
                {(h.media_type ?? "media").replace("_", " ")} #{h.media_id}
              </p>
              <p className="truncate text-slate-500">{h.actor ?? "system"}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge variant={h.decision === "approved" ? "success" : "danger"}>
                {h.decision ?? "—"}
              </Badge>
              <span className="text-slate-500">{timeAgo(h.created_at)}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function AdminPhotoReviewPage() {
  const [items, setItems] = useState<MediaReviewItem[]>([]);
  const [history, setHistory] = useState<MediaReviewHistoryItem[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    adminApi
      .listMediaReviews("pending")
      .then((r) => {
        const all = [
          ...r.data.avatars,
          ...r.data.photos,
          ...r.data.intro_reels,
          ...r.data.message_images,
        ];
        setItems(all);
        setHistory(r.data.history ?? []);
        if (all.length > 0) {
          const firstKey = `${all[0].type}-${all[0].id}`;
          setSelectedKey((prev) =>
            prev && all.some((i) => `${i.type}-${i.id}` === prev) ? prev : firstKey,
          );
        } else {
          setSelectedKey(null);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selected = useMemo(
    () => items.find((i) => `${i.type}-${i.id}` === selectedKey) ?? null,
    [items, selectedKey],
  );

  // Keep the selection valid as the queue changes (e.g. after a decision removes
  // the current item). Without this, selectedKey dangles and the page gets stuck
  // on "Loading review queue…" with items still pending.
  useEffect(() => {
    if (items.length === 0) {
      if (selectedKey !== null) setSelectedKey(null);
      return;
    }
    const stillThere = items.some((i) => `${i.type}-${i.id}` === selectedKey);
    if (!stillThere) {
      setSelectedKey(`${items[0].type}-${items[0].id}`);
    }
  }, [items, selectedKey]);

  const mediaType = useMemo(() => {
    if (!selected) return null;
    if (selected.type === "avatar") return "avatar" as const;
    if (selected.type === "photo") return "photo" as const;
    if (selected.type === "intro_reel") return "intro_reel" as const;
    return "message_image" as const;
  }, [selected]);

  async function decide(decision: "approved" | "rejected") {
    if (!selected || !mediaType) return;
    const key = `${mediaType}-${selected.id}`;
    setBusyId(key);
    setError(null);
    try {
      await adminApi.decideMedia(mediaType, selected.id, decision);
      const remaining = items.filter(
        (i) => !(i.type === selected.type && i.id === selected.id),
      );
      setItems(remaining);
      setSelectedKey(
        remaining.length > 0
          ? `${remaining[0].type}-${remaining[0].id}`
          : null,
      );
      // Resync from the server so the "Recent decisions" panel updates and any
      // newly-uploaded items appear.
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Review failed");
      // Another moderator may have already handled this item; resync the queue.
      load();
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="flex h-[calc(100vh-8rem)] flex-col gap-4">
        <Card className="p-8 text-center">
          <p className="text-slate-400">
            {error ?? "No pending photos or videos in the review queue."}
          </p>
        </Card>
        <ReviewHistory history={history} />
      </div>
    );
  }

  if (!selected) {
    return <p className="text-slate-400">Loading review queue…</p>;
  }

  const isVideo =
    selected.type === "intro_reel" &&
    selected.url &&
    !selected.url.includes("youtube") &&
    !selected.url.includes("vimeo");

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-medium text-slate-300">
              Pending queue
            </CardTitle>
            <p className="text-xs text-slate-500">{items.length} items</p>
          </CardHeader>
          <div className="flex-1 overflow-y-auto">
            {items.map((item) => {
              const key = `${item.type}-${item.id}`;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  className={cn(
                    "w-full border-b border-slate-800 px-4 py-3 text-left transition-colors",
                    selectedKey === key ? "bg-slate-800" : "hover:bg-slate-800/50",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-white">{item.user.name}</p>
                    <Badge variant="info">{item.type.replace("_", " ")}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{item.user.email}</p>
                </button>
              );
            })}
          </div>
        </Card>
        <ReviewHistory history={history} />
      </div>

      <div className="grid min-w-0 flex-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <CardContent className="p-0">
            {selected.url && isVideo ? (
              <video
                src={selected.url}
                controls
                className="max-h-[420px] w-full rounded-lg"
              />
            ) : selected.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selected.url}
                alt="Review content"
                className="max-h-[420px] w-full rounded-lg object-contain"
              />
            ) : (
              <p className="text-slate-500">No preview available.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            <div>
              <p className="text-xs uppercase text-slate-500">Type</p>
              <Badge variant="info" className="mt-1 capitalize">
                {selected.type.replace("_", " ")}
              </Badge>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">User</p>
              <Link
                href={`/admin/users/${selected.user.id}`}
                className="text-sky-400 hover:underline"
              >
                {selected.user.name}
              </Link>
              <p className="text-sm text-slate-500">{selected.user.email}</p>
            </div>
            {selected.conversation_id && (
              <p className="text-sm text-slate-400">
                Conversation #{selected.conversation_id}
              </p>
            )}
            {error && <p className="text-sm text-red-400">{error}</p>}
            <div className="flex gap-2">
              <AdminButton
                size="sm"
                disabled={busyId !== null}
                onClick={() => void decide("approved")}
              >
                Approve
              </AdminButton>
              <AdminButton
                size="sm"
                variant="destructive"
                disabled={busyId !== null}
                onClick={() => void decide("rejected")}
              >
                Reject
              </AdminButton>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
