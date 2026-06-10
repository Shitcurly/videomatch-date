"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MessageCircle, Search } from "lucide-react";
import { ConversationInboxRow } from "@/components/chat/conversation-inbox-row";
import { InboxFilterChips, type InboxFilter } from "@/components/chat/inbox-filter-chips";
import { InboxSkeleton } from "@/components/chat/chat-skeletons";
import { useMessagesInbox } from "@/providers/messages-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { api, type Conversation } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useInboxTyping } from "@/providers/inbox-typing-provider";
import { usePresence } from "@/providers/presence-provider";
import { usePathname } from "next/navigation";

function applyInboxFilter(conversations: Conversation[], filter: InboxFilter): Conversation[] {
  switch (filter) {
    case "pinned":
      return conversations.filter((c) => c.is_pinned);
    case "unread":
      return conversations.filter((c) => c.unread_count > 0);
    case "your_turn":
      return conversations.filter((c) => c.your_turn && !c.closed_at);
    case "closed":
      return conversations.filter((c) => !!c.closed_at);
    default:
      return conversations;
  }
}

export function MessagesInbox({ className }: { className?: string }) {
  const pathname = usePathname();
  const { conversations: baseConversations, loading, error, togglePin } = useMessagesInbox();
  const { isUserOnline } = usePresence();
  const { isTyping } = useInboxTyping();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [searchResults, setSearchResults] = useState<Conversation[] | null>(null);
  const [searching, setSearching] = useState(false);
  const debouncedQuery = useDebouncedValue(query, 250);
  const activeId = pathname.match(/^\/messages\/(\d+)/)?.[1];

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) {
      setSearchResults(null);
      setSearching(false);
      return;
    }

    setSearching(true);
    api
      .getConversations({ q })
      .then((r) => setSearchResults(r.data))
      .catch(() => setSearchResults([]))
      .finally(() => setSearching(false));
  }, [debouncedQuery]);

  const sourceList = searchResults ?? baseConversations;

  const filterCounts = useMemo(
    () => ({
      pinned: baseConversations.filter((c) => c.is_pinned).length,
      unread: baseConversations.filter((c) => c.unread_count > 0).length,
      your_turn: baseConversations.filter((c) => c.your_turn && !c.closed_at).length,
      closed: baseConversations.filter((c) => !!c.closed_at).length,
    }),
    [baseConversations],
  );

  const filtered = useMemo(
    () => applyInboxFilter(sourceList, filter),
    [sourceList, filter],
  );

  const showLoading = loading || searching;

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
          Pin favorites · swipe left on mobile to pin
        </p>
        <label className="relative mt-4 block">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or message…"
            className="w-full rounded-xl border border-accent-soft bg-canvas py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
            aria-label="Search conversations"
          />
        </label>
        <InboxFilterChips active={filter} counts={filterCounts} onChange={setFilter} />
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {showLoading && <InboxSkeleton rows={searchResults ? 3 : 5} />}

        {error && (
          <p className="mx-2 rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>
        )}

        {!showLoading && filtered.length === 0 && !error && (
          <div className="px-4 py-10 text-center">
            <MessageCircle className="mx-auto text-accent" size={32} />
            <p className="mt-3 text-sm text-ink-muted">
              {query || filter !== "all"
                ? "No conversations match your filters"
                : "No conversations yet"}
            </p>
            {!query && filter === "all" && (
              <Link href="/discover" className="mt-4 inline-block">
                <Button size="sm">Discover introductions</Button>
              </Link>
            )}
          </div>
        )}

        {filtered.map((conversation) => (
          <ConversationInboxRow
            key={conversation.id}
            conversation={conversation}
            isActive={activeId === String(conversation.id)}
            online={isUserOnline(conversation.other_user.id)}
            typing={isTyping(conversation.id)}
            onTogglePin={(id, pinned) => void togglePin(id, pinned)}
          />
        ))}
      </div>
    </aside>
  );
}
