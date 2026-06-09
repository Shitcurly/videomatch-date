"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Search } from "lucide-react";
import { useMessagesInbox } from "@/providers/messages-context";
import { formatChatTime, matchSourceLabel } from "@/lib/chat-utils";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function MessagesInbox({ className }: { className?: string }) {
  const pathname = usePathname();
  const { conversations, loading, error } = useMessagesInbox();
  const activeId = pathname.match(/^\/messages\/(\d+)/)?.[1];

  return (
    <aside
      className={cn(
        "flex h-full min-h-[70vh] flex-col border-accent-soft lg:border-r",
        className,
      )}
    >
      <div className="border-b border-accent-soft/60 px-4 py-5">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
          Conversation atelier
        </p>
        <h1 className="font-display mt-1 text-2xl text-ink">Messages</h1>
        <p className="mt-1 text-xs text-ink-muted">
          Unread and your-turn chats rise to the top
        </p>
        <label className="relative mt-4 block">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            placeholder="Search conversations…"
            className="w-full rounded-xl border border-accent-soft bg-canvas py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
            disabled
            aria-label="Search conversations"
          />
        </label>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {loading && (
          <p className="px-3 py-6 text-sm text-ink-muted">Loading conversations…</p>
        )}

        {error && (
          <p className="mx-2 rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>
        )}

        {!loading && conversations.length === 0 && !error && (
          <div className="px-4 py-10 text-center">
            <MessageCircle className="mx-auto text-accent" size={32} />
            <p className="mt-3 text-sm text-ink-muted">No conversations yet</p>
            <Link href="/discover" className="mt-4 inline-block">
              <Button size="sm">Discover introductions</Button>
            </Link>
          </div>
        )}

        {conversations.map((conversation) => {
          const isActive = activeId === String(conversation.id);
          const previewPrefix =
            conversation.last_message?.user_id !== conversation.other_user.id
              ? "You: "
              : "";

          return (
            <Link
              key={conversation.id}
              href={`/messages/${conversation.id}`}
              className={cn(
                "mb-1 block rounded-2xl px-3 py-3 transition-colors",
                isActive ? "bg-accent-soft/70" : "hover:bg-accent-soft/35",
                conversation.closed_at && "opacity-75",
              )}
            >
              <div className="flex items-start gap-3">
                <div className="relative shrink-0">
                  <div className="h-12 w-12 overflow-hidden rounded-full bg-accent-soft">
                    {conversation.other_user.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={conversation.other_user.avatar_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-display text-lg text-accent">
                        {conversation.other_user.first_name[0]}
                      </div>
                    )}
                  </div>
                  {conversation.unread_count > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-surface bg-accent" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-medium text-ink">
                      {conversation.other_user.first_name}
                    </p>
                    {conversation.last_message && (
                      <span className="shrink-0 text-[10px] text-ink-muted">
                        {formatChatTime(conversation.last_message.created_at)}
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                    {previewPrefix}
                    {conversation.last_message?.body ?? "Say hello"}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {conversation.your_turn && !conversation.closed_at && (
                      <Badge className="bg-sky/25 px-2 py-0.5 text-[10px] text-ink">
                        Your turn
                      </Badge>
                    )}
                    {conversation.unread_count > 0 && (
                      <Badge className="bg-accent px-2 py-0.5 text-[10px] text-ink">
                        {conversation.unread_count} new
                      </Badge>
                    )}
                    <span className="text-[10px] text-ink-muted">
                      {matchSourceLabel(conversation.match_source)}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
