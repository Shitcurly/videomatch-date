"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Images, Plus, Star, X } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { api, ApiError, type ProfilePhoto } from "@/lib/api";
import { mediaUrl } from "@/lib/media-url";
import { subscribePrivateChannel } from "@/lib/echo-subscriptions";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

type PhotoManagerProps = {
  open: boolean;
  onToggle: () => void;
};

export function PhotoManager({ open, onToggle }: PhotoManagerProps) {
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
    <GlassPanel id="edit-photos" className="shrink-0 scroll-mt-24 overflow-hidden p-0">
      <button
        type="button"
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left sm:gap-4 sm:px-5 sm:py-4"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            photos.length > 0 ? "bg-accent-soft/70 text-ink" : "bg-input text-ink-muted",
          )}
        >
          <Images size={18} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-display text-base text-ink sm:text-lg">Photos</span>
          <span className="mt-0.5 block text-xs text-ink-muted">
            {loading
              ? "Loading…"
              : `${photos.length}/${max} photos · star one as main`}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "shrink-0 text-ink-muted transition-transform duration-200",
            open && "rotate-180",
          )}
          size={18}
          aria-hidden
        />
      </button>

      {open && (
        <div className="border-t border-accent-soft/50 px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
          {error && (
            <p className="mb-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          {loading ? (
            <p className="text-sm text-ink-muted">Loading photos…</p>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-6">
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
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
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

                  <div className="absolute right-1 top-1 flex flex-col gap-1 sm:hidden">
                    {!p.is_primary && (
                      <button
                        type="button"
                        onClick={() => makePrimary(p.id)}
                        disabled={busy}
                        aria-label="Set as main photo"
                        className="rounded-full bg-surface/95 p-1.5 text-ink shadow-sm"
                      >
                        <Star size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      disabled={busy}
                      aria-label="Remove photo"
                      className="rounded-full bg-surface/95 p-1.5 text-danger shadow-sm"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="absolute inset-0 hidden items-center justify-center gap-2 bg-ink/40 opacity-0 transition sm:flex sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    {!p.is_primary && (
                      <button
                        type="button"
                        onClick={() => makePrimary(p.id)}
                        disabled={busy}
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
        </div>
      )}
    </GlassPanel>
  );
}
