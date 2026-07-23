"use client";

import { useEffect, useState } from "react";
import { ImageIcon, Mic } from "lucide-react";
import { api, type Message } from "@/lib/api";
import { formatMessageTime } from "@/lib/chat-utils";
import { cn } from "@/lib/utils";

export function ConversationMediaGallery({
  conversationId,
  className,
}: {
  conversationId: number;
  className?: string;
}) {
  const [items, setItems] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getConversationMedia(conversationId)
      .then((r) => {
        setItems(r.data);
        setError(null);
      })
      .catch(() => setError("Could not load shared media"))
      .finally(() => setLoading(false));
  }, [conversationId]);

  if (loading) {
    return <p className={cn("text-sm text-ink-muted", className)}>Loading shared media…</p>;
  }

  if (error) {
    return <p className={cn("text-sm text-danger", className)}>{error}</p>;
  }

  if (items.length === 0) {
    return (
      <p className={cn("text-sm text-ink-muted", className)}>
        No photos or voice messages shared yet.
      </p>
    );
  }

  const images = items.filter((m) => m.type === "image");
  const voices = items.filter((m) => m.type === "voice");

  return (
    <div className={cn("space-y-4", className)}>
      {images.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1 text-xs font-medium uppercase tracking-[0.15em] text-ink-muted">
            <ImageIcon size={12} />
            Photos ({images.length})
          </p>
          <div className="grid grid-cols-3 gap-2">
            {images.map((m) => (
              <a
                key={m.id}
                href={m.attachment?.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square overflow-hidden rounded-xl bg-accent-soft"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.attachment?.url}
                  alt={m.attachment?.name ?? "Shared photo"}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition-transform group-hover:scale-105"
                />
                <span className="absolute bottom-1 right-1 rounded bg-surface/80 px-1 text-[10px] text-ink-muted">
                  {formatMessageTime(m.created_at)}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      {voices.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1 text-xs font-medium uppercase tracking-[0.15em] text-ink-muted">
            <Mic size={12} />
            Voice ({voices.length})
          </p>
          <ul className="space-y-2">
            {voices.map((m) => (
              <li
                key={m.id}
                className="rounded-xl border border-accent-soft bg-canvas px-3 py-2"
              >
                <audio controls src={m.attachment?.url} className="h-9 w-full max-w-full" />
                <p className="mt-1 text-[10px] text-ink-muted">
                  {formatMessageTime(m.created_at)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
