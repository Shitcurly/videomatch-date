"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { MessagesInbox } from "@/components/chat/messages-inbox";
import { MessagesProvider, useMessagesInbox } from "@/providers/messages-context";
import { InboxTypingProvider } from "@/providers/inbox-typing-provider";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

function MessagesLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isThread = /^\/messages\/\d+/.test(pathname);
  const { conversations } = useMessagesInbox();
  const { userId } = useSession();

  return (
    <InboxTypingProvider
      conversationIds={conversations.map((c) => c.id)}
      currentUserId={userId}
    >
      <div
        className={cn(
          "mx-auto w-full max-w-6xl",
          "lg:grid lg:min-h-[calc(100vh-8rem)] lg:grid-cols-[minmax(280px,300px)_minmax(0,1fr)]",
        )}
      >
        <MessagesInbox className={cn(isThread && "max-lg:hidden")} />
        <div className={cn("min-w-0 px-0 lg:px-6", !isThread && "max-lg:hidden lg:block")}>
          {children}
        </div>
      </div>
    </InboxTypingProvider>
  );
}

export default function MessagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <MessagesProvider>
        <MessagesLayoutInner>{children}</MessagesLayoutInner>
      </MessagesProvider>
    </AppShell>
  );
}
