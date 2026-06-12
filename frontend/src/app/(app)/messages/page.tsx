"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { useMessagesInbox } from "@/providers/messages-context";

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
      router.replace(`/messages/${target.id}`);
    }
  }, [loading, conversations, router]);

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
    <p className="hidden py-10 text-sm text-ink-muted lg:block lg:px-2">
      Select a conversation from your inbox.
    </p>
  );
}
