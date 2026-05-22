"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Conversation } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getConversations()
      .then((r) => setConversations(r.data))
      .catch((e: ApiError) => setError(e.message));
  }, []);

  return (
    <AppShell>
      <h1 className="font-display text-3xl text-ink">Messages</h1>
      <p className="mt-2 text-ink-muted">Thoughtful conversations, not endless inbox noise</p>

      {error && (
        <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      <div className="mt-10 space-y-3">
        {conversations.length === 0 && !error && (
          <GlassPanel className="p-10 text-center">
            <MessageCircle className="mx-auto text-accent" size={40} />
            <p className="mt-4 text-ink-muted">No conversations yet</p>
            <Link href="/discover" className="mt-6 inline-block">
              <Button>Discover introductions</Button>
            </Link>
          </GlassPanel>
        )}

        {conversations.map((c) => (
          <Link key={c.id} href={`/messages/${c.id}`}>
            <GlassPanel
              className={cn(
                "flex items-center gap-4 p-4 transition hover:shadow-[var(--shadow-lift)]",
                c.closed_at && "opacity-70",
              )}
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-accent-soft">
                {c.other_user.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.other_user.avatar_url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-display text-accent">
                    {c.other_user.first_name[0]}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">{c.other_user.first_name}</p>
                <p className="truncate text-sm text-ink-muted">
                  {c.last_message?.body ?? "Say hello"}
                </p>
              </div>
              {c.unread_count > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-ink">
                  {c.unread_count}
                </span>
              )}
            </GlassPanel>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
