"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { MessagesInbox } from "@/components/chat/messages-inbox";
import { MessagesProvider } from "@/providers/messages-context";
import { cn } from "@/lib/utils";

function MessagesLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isThread = /^\/messages\/\d+/.test(pathname);

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-6xl",
        "max-lg:flex max-lg:min-h-0 max-lg:flex-1 max-lg:flex-col",
        isThread && "max-lg:overflow-hidden",
        "lg:grid lg:h-[calc(100dvh-10rem)] lg:grid-cols-[minmax(280px,300px)_minmax(0,1fr)] lg:overflow-hidden",
      )}
    >
      <MessagesInbox className={cn(isThread && "max-lg:hidden")} />
      <div
        className={cn(
          "min-w-0 px-0 lg:px-6",
          isThread
            ? "flex min-h-0 flex-1 flex-col overflow-hidden"
            : "max-lg:hidden lg:block",
        )}
      >
        {children}
      </div>
    </div>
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
