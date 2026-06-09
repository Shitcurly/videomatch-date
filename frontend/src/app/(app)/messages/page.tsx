"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { ConversationContextRail } from "@/components/chat/conversation-context-rail";
import { useMessagesInbox } from "@/providers/messages-context";

export default function MessagesPage() {
  const { conversations, loading } = useMessagesInbox();

  if (loading) {
    return <p className="py-10 text-sm text-ink-muted lg:px-2">Loading…</p>;
  }

  if (conversations.length === 0) {
    return (
      <GlassPanel className="flex min-h-[50vh] flex-col items-center justify-center p-10 text-center">
        <MessageCircle className="text-accent" size={40} />
        <p className="mt-4 text-ink-muted">No conversations yet</p>
        <Link href="/discover" className="mt-6 inline-block">
          <Button>Discover introductions</Button>
        </Link>
      </GlassPanel>
    );
  }

  return (
    <div className="min-h-[70vh] lg:grid lg:grid-cols-[minmax(0,1fr)_300px]">
      <GlassPanel className="flex min-h-[70vh] flex-col items-center justify-center p-10 text-center max-lg:min-h-[40vh]">
        <MessageCircle className="text-accent" size={48} />
        <p className="font-display mt-4 text-2xl text-ink">Choose a conversation</p>
        <p className="mt-2 max-w-sm text-sm text-ink-muted">
          <span className="lg:hidden">Tap a conversation above to open the thread. </span>
          <span className="hidden lg:inline">
            Pick someone from your inbox to continue a thoughtful exchange. Unread and
            your-turn chats are sorted to the top.
          </span>
        </p>
      </GlassPanel>
      <ConversationContextRail detail={null} className="hidden lg:flex" />
    </div>
  );
}
