"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Star, X, Plus } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { api, ApiError, type ProfilePhoto } from "@/lib/api";
import { mediaUrl } from "@/lib/media-url";
import { subscribePrivateChannel } from "@/lib/echo-subscriptions";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

export function PhotoManager() {
  const { userId } = useSession();
  const [photos, setPhotos] = useState<ProfilePhoto[]>([]);
  const [max, setMax] = useState(6);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback((showSpinner = false) => {
    if (showSpinner) setLoading(true);
    return api
      .getPhotos()
      .then((r) => {
        setPhotos(r.data);
        setMax(r.meta.max);
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void refresh(true);
  }, [refresh]);

  // Moderation happens out-of-band in the admin panel. Prefer a realtime push
  // so an approval flips "In review" → visible instantly; the tab-focus refetch
  // below is a fallback for when the socket is unavailable.
  useEffect(() => {
    if (!userId) return;
    return subscribePrivateChannel(`user.${userId}`, "photo.moderated", () => {
      void refresh(false);
    });
  }, [userId, refresh]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [refresh]);

  async function onAdd(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const res = await api.uploadPhoto(file);
      setPhotos(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function makePrimary(id: number) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.setPrimaryPhoto(id);
      setPhotos(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update main photo.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.deletePhoto(id);
      setPhotos(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove photo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassPanel className="mb-8 p-6 md:p-8">
      <div className="mb-4">
        <h2 className="font-display text-xl text-ink">Photo gallery</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Add up to {max} photos. The starred one is your main photo, shown first in
          introductions. New photos are reviewed before others see them.
        </p>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-ink-muted">Loading photos…</p>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {photos.map((p) => (
            <div
              key={p.id}
              className={cn(
                "group relative aspect-square overflow-hidden rounded-xl ring-2",
                p.is_primary ? "ring-accent" : "ring-accent-soft",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl(p.url) ?? p.url}
                alt=""
                className="h-full w-full object-cover"
              />

              {p.is_primary && (
                <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-white">
                  <Star size={10} fill="currentColor" />
                  Main
                </span>
              )}
              {p.review_status === "pending" && (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] text-white">
                  In review
                </span>
              )}

              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink/40 opacity-0 transition group-hover:opacity-100">
                {!p.is_primary && (
                  <button
                    type="button"
                    onClick={() => makePrimary(p.id)}
                    disabled={busy}
                    title="Set as main photo"
                    aria-label="Set as main photo"
                    className="rounded-full bg-surface/90 p-2 text-ink hover:bg-surface"
                  >
                    <Star size={16} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(p.id)}
                  disabled={busy}
                  title="Remove photo"
                  aria-label="Remove photo"
                  className="rounded-full bg-surface/90 p-2 text-danger hover:bg-surface"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ))}

          {photos.length < max && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-accent-soft text-ink-muted transition-colors hover:border-accent hover:text-ink disabled:opacity-50"
            >
              <Plus size={22} />
              <span className="text-xs">Add</span>
            </button>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={onAdd}
        disabled={busy}
      />
    </GlassPanel>
  );
}
