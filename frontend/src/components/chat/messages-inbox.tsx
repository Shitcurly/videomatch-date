"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownUp, MessageCircle, Search } from "lucide-react";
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

type InboxSort = "unread" | "recent";

const SORT_STORAGE_KEY = "vmatch:inbox-sort";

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

function sortConversations(
  conversations: Conversation[],
  sort: InboxSort,
): Conversation[] {
  if (sort === "unread") return conversations;

  return [...conversations].sort((a, b) => {
    const pinA = a.is_pinned ? 1 : 0;
    const pinB = b.is_pinned ? 1 : 0;
    if (pinA !== pinB) return pinB - pinA;

    const timeA = a.last_message?.created_at ?? a.matched_at;
    const timeB = b.last_message?.created_at ?? b.matched_at;
    return new Date(timeB).getTime() - new Date(timeA).getTime();
  });
}

export function MessagesInbox({ className }: { className?: string }) {
  const pathname = usePathname();
  const { conversations: baseConversations, loading, error, togglePin } = useMessagesInbox();
  const { isUserOnline } = usePresence();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [sort, setSort] = useState<InboxSort>("unread");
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
    try {
      const saved = localStorage.getItem(SORT_STORAGE_KEY);
      if (saved === "recent" || saved === "unread") setSort(saved);
    } catch {
      // ignore
    }
  }, []);

  function toggleSort() {
    setSort((prev) => {
      const next = prev === "unread" ? "recent" : "unread";
      try {
        localStorage.setItem(SORT_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }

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
    () => sortConversations(applyInboxFilter(sourceList, filter), sort),
    [sourceList, filter, sort],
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
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-xl text-ink">Messages</h1>
          <button
            type="button"
            onClick={toggleSort}
            title={
              sort === "unread"
                ? "Sorted unread first — switch to recent"
                : "Sorted by recent — switch to unread first"
            }
            aria-label={
              sort === "unread"
                ? "Sort by recent activity"
                : "Sort unread first"
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-accent-soft bg-surface px-2.5 text-[11px] font-medium text-ink-muted transition-colors duration-150 ease-out hover:border-accent hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowDownUp size={12} aria-hidden />
            {sort === "unread" ? "Unread first" : "Recent"}
          </button>
        </div>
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
            className="w-full rounded-xl border border-accent-soft bg-canvas py-2 pl-9 pr-14 text-sm outline-none transition-colors duration-150 ease-out focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/40"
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
          <p className="mx-2 rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
            {error}
          </p>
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
