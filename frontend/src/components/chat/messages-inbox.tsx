"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { usePresence } from "@/providers/presence-provider";
import { usePathname } from "next/navigation";
import { INBOX_SEARCH_FOCUS_EVENT } from "@/lib/inbox-search";

function applyInboxFilter(conversations: Conversation[], filter: InboxFilter): Conversation[] {
  switch (filter) {
    case "unread":
      return conversations.filter((c) => c.unread_count > 0 && !c.closed_at);
    case "archived":
      return conversations.filter((c) => !!c.closed_at);
    default:
      return conversations.filter((c) => !c.closed_at);
  }
}

export function MessagesInbox({ className }: { className?: string }) {
  const pathname = usePathname();
  const { conversations: baseConversations, loading, error, togglePin } = useMessagesInbox();
  const { isUserOnline } = usePresence();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [searchResults, setSearchResults] = useState<Conversation[] | null>(null);
  const [searching, setSearching] = useState(false);
  const debouncedQuery = useDebouncedValue(query, 250);
  const activeId = pathname.match(/^\/messages\/(\d+)/)?.[1];
  const searchRef = useRef<HTMLInputElement>(null);
  const searchHotkey =
    typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
      ? "⌘K"
      : "Ctrl+K";

  useEffect(() => {
    function onFocusSearch() {
      searchRef.current?.focus();
      searchRef.current?.select();
    }
    window.addEventListener(INBOX_SEARCH_FOCUS_EVENT, onFocusSearch);
    return () => window.removeEventListener(INBOX_SEARCH_FOCUS_EVENT, onFocusSearch);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("focus") !== "search") return;

    const id = window.requestAnimationFrame(() => {
      searchRef.current?.focus();
      searchRef.current?.select();
    });

    params.delete("focus");
    const next = params.toString();
    const path = window.location.pathname;
    window.history.replaceState({}, "", next ? `${path}?${next}` : path);

    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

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
      unread: baseConversations.filter((c) => c.unread_count > 0 && !c.closed_at).length,
      archived: baseConversations.filter((c) => !!c.closed_at).length,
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
        "flex min-h-0 flex-1 flex-col border-accent-soft lg:h-full lg:flex-none lg:border-r",
        className,
      )}
    >
      <div className="border-b border-accent-soft/60 px-4 py-4">
        <h1 className="font-display text-xl text-ink">Messages</h1>
        <label className="relative mt-3 block">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or message…"
            className="w-full rounded-xl border border-accent-soft bg-canvas py-2 pl-9 pr-14 text-sm outline-none focus:border-accent"
            aria-label="Search conversations"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-accent-soft bg-surface px-1.5 py-0.5 font-sans text-[10px] text-ink-muted sm:inline">
            {searchHotkey}
          </kbd>
        </label>
        <InboxFilterChips active={filter} counts={filterCounts} onChange={setFilter} />
      </div>

      <div className="scrollbar-none flex-1 overflow-y-auto px-2 py-2">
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
            typing={false}
            onTogglePin={(id, pinned) => void togglePin(id, pinned)}
          />
        ))}
      </div>
    </aside>
  );
}
