"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { GifContent } from "@/lib/chat-content";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

type GifPickerProps = {
  onSelect: (gif: GifContent) => void;
  className?: string;
};

type GifItem = {
  id: string;
  title: string;
  preview_url: string;
  url: string;
  width: number;
  height: number;
};

const MOODS = [
  { label: "Trending", q: "" },
  { label: "Happy", q: "Happy" },
  { label: "Love", q: "Love" },
  { label: "Funny", q: "Funny" },
  { label: "Dance", q: "Dance" },
  { label: "Yes", q: "Yes" },
  { label: "Thanks", q: "Thanks" },
  { label: "Wow", q: "Wow" },
  { label: "Cat", q: "Cat" },
  { label: "Dog", q: "Dog" },
];

export function GifPicker({ onSelect, className }: GifPickerProps) {
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, 300);
  const [mood, setMood] = useState("");
  const [items, setItems] = useState<GifItem[]>([]);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const activeQuery = debounced.trim() || mood;

  const load = useCallback(
    async (nextOffset: number, replace: boolean) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);
      setError(null);
      try {
        const res = activeQuery
          ? await api.searchGiphy({
              q: activeQuery,
              offset: nextOffset,
              limit: 36,
            })
          : await api.trendingGiphy({ offset: nextOffset, limit: 36 });
        setItems((prev) => (replace ? res.data : [...prev, ...res.data]));
        if (replace) setHidden(new Set());
        setOffset(nextOffset + res.data.length);
        setTotal(res.meta?.total_count ?? res.data.length);
        setSource(res.meta?.source ?? null);
        if (replace && res.data.length === 0) {
          setError("No GIFs available right now.");
        }
      } catch (e) {
        const msg =
          e instanceof Error && e.message
            ? e.message
            : "Could not load GIFs. Try again.";
        setError(msg);
        if (replace) setItems([]);
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [activeQuery],
  );

  useEffect(() => {
    void load(0, true);
  }, [load]);

  function onScroll() {
    const el = scrollerRef.current;
    if (!el || loadingRef.current) return;
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 80) return;
    if (offset >= total && total > 0) return;
    void load(offset, false);
  }

  const visible = items.filter((g) => !hidden.has(g.id));

  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-2", className)}>
      <label className="block px-1">
        <span className="sr-only">Search GIFs</span>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim()) setMood("");
          }}
          placeholder="Search GIPHY…"
          className="w-full rounded-xl border border-accent-soft bg-canvas px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </label>

      <div className="flex shrink-0 gap-1 overflow-x-auto px-0.5 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {MOODS.map((m) => (
          <button
            key={m.label}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery("");
              setMood(m.q);
            }}
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors",
              (m.q === "" ? mood === "" && !query.trim() : mood === m.q) &&
                !query.trim()
                ? "bg-ink text-[var(--accent-fg,#fff)]"
                : "bg-accent-soft/40 text-ink-muted hover:bg-accent-soft/70 hover:text-ink",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="scrollbar-none grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3"
        role="listbox"
        aria-label="GIF results"
      >
        {visible.map((gif) => (
          <button
            key={gif.id}
            type="button"
            role="option"
            className="overflow-hidden rounded-xl bg-accent-soft/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={() =>
              onSelect({
                id: gif.id,
                title: gif.title,
                url: gif.url,
                preview_url: gif.preview_url,
                width: gif.width,
                height: gif.height,
                provider: "giphy",
              })
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={gif.preview_url}
              alt={gif.title || "GIF"}
              loading="lazy"
              decoding="async"
              className="aspect-square h-full w-full object-cover"
              onError={() => {
                setHidden((prev) => {
                  const next = new Set(prev);
                  next.add(gif.id);
                  return next;
                });
              }}
            />
          </button>
        ))}
      </div>

      {loading && (
        <p className="text-center text-xs text-ink-muted">Loading…</p>
      )}
      {error && (
        <div className="space-y-2 text-center" role="alert">
          <p className="text-xs text-danger">{error}</p>
          <button
            type="button"
            onClick={() => void load(0, true)}
            className="text-xs font-medium text-accent underline-offset-2 hover:underline"
          >
            Retry
          </button>
        </div>
      )}
      {!loading && !error && visible.length === 0 && (
        <p className="text-center text-xs text-ink-muted">No GIFs found</p>
      )}
      <p className="text-center text-[10px] text-ink-muted">
        via GIPHY
        {source === "catalog" ? " · offline pack" : ""}
      </p>
    </div>
  );
}
