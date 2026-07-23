"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle, Search } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { useMessagesInbox } from "@/providers/messages-context";
import { focusInboxSearch } from "@/lib/inbox-search";
import { prefetchThread } from "@/lib/chat-thread-cache";

/**
 * Preserves prior desktop workflow: auto-open first unread/open conversation.
 * Empty / select states remain for mobile and the brief moment before replace.
 */
export default function MessagesPage() {
  const router = useRouter();
  const { conversations, loading } = useMessagesInbox();

  useEffect(() => {
    if (loading || conversations.length === 0) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;

    const target =
      conversations.find((c) => c.unread_count > 0 && !c.closed_at) ??
      conversations.find((c) => !c.closed_at) ??
      conversations[0];

    if (target) {
      prefetchThread(target.id);
      router.prefetch(`/messages/${target.id}`);
      router.replace(`/messages/${target.id}`);
    }
  }, [loading, conversations, router]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center lg:min-h-full">
        <p className="text-sm text-ink-muted">Loading conversations…</p>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <GlassPanel className="flex min-h-[50vh] flex-col items-center justify-center p-10 text-center lg:min-h-full">
        <MessageCircle className="text-accent" size={40} />
        <p className="mt-4 font-display text-xl text-ink">No conversations yet</p>
        <p className="mt-2 max-w-sm text-sm text-ink-muted">
          When you match with someone, your chats will appear here.
        </p>
        <Link href="/discover" className="mt-6 inline-block">
          <Button>Discover introductions</Button>
        </Link>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel className="hidden min-h-full flex-col items-center justify-center p-10 text-center lg:flex">
      <MessageCircle className="text-accent" size={36} />
      <p className="mt-4 font-display text-xl text-ink">Select a conversation</p>
      <p className="mt-2 max-w-sm text-sm text-ink-muted">
        Pick someone from your inbox, or press{" "}
        <kbd className="rounded border border-accent-soft bg-canvas px-1.5 py-0.5 text-[11px]">
          ⌘K
        </kbd>{" "}
        /{" "}
        <kbd className="rounded border border-accent-soft bg-canvas px-1.5 py-0.5 text-[11px]">
          Ctrl+K
        </kbd>{" "}
        to search.
      </p>
      <Button
        size="sm"
        variant="secondary"
        className="mt-6 gap-1.5"
        onClick={() => focusInboxSearch()}
      >
        <Search size={14} />
        Search conversations
      </Button>
    </GlassPanel>
  );
}
