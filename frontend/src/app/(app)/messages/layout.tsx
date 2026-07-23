"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { MessagesInbox } from "@/components/chat/messages-inbox";
import {
  ChatFocusProvider,
  useChatFocus,
} from "@/providers/chat-focus-provider";
import { cn } from "@/lib/utils";

/**
 * Three-zone responsive chat shell:
 * - Mobile (<lg): single column — inbox OR thread
 * - Desktop (lg): inbox + thread
 * - Wide (xl): inbox + thread + optional context rail (rail rendered inside thread)
 * Focus mode collapses the inbox so the active thread fills the viewport.
 */
function MessagesLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isThread = /^\/messages\/\d+/.test(pathname);
  const { focusMode } = useChatFocus();

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-7xl",
        "max-lg:flex max-lg:min-h-0 max-lg:flex-1 max-lg:flex-col",
        isThread && "max-lg:overflow-hidden",
        "lg:grid lg:h-[calc(100dvh-10rem)] lg:min-h-0 lg:overflow-hidden",
        focusMode && isThread
          ? "lg:grid-cols-1"
          : "lg:grid-cols-[minmax(260px,300px)_minmax(0,1fr)]",
      )}
    >
      <MessagesInbox
        className={cn(
          "min-w-0",
          isThread && "max-lg:hidden",
          focusMode && isThread && "lg:hidden",
        )}
      />
      <div
        className={cn(
          "min-w-0",
          focusMode ? "lg:px-2" : "lg:px-4 xl:px-6",
          isThread
            ? "flex h-full min-h-0 flex-1 flex-col overflow-hidden"
            : "max-lg:hidden lg:block lg:h-full",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export default function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell>
      <ChatFocusProvider>
        <MessagesLayoutInner>{children}</MessagesLayoutInner>
      </ChatFocusProvider>
    </AppShell>
  );
}
