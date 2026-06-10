"use client";

import { useEffect } from "react";
import { signOut } from "@/lib/auth";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AppNavLinks } from "@/components/navigation/app-nav-links";
import { NotificationBell } from "@/components/app/notification-bell";
import { NotificationToasts } from "@/components/app/notification-toasts";
import { NotificationProvider } from "@/providers/notification-provider";
import { EmailVerificationBanner } from "@/components/app/email-verification-banner";
import { registerServiceWorker } from "@/lib/push";
import { ChatRealtimeProvider } from "@/providers/chat-realtime-provider";
import { PresenceProvider } from "@/providers/presence-provider";
import { SessionProvider, useSession } from "@/providers/session-provider";
import { AUTH_CHANGED_EVENT } from "@/lib/auth";
import { getEcho, refreshEchoAuth } from "@/lib/echo";

function AppShellInner({
  children,
  completionPercent,
}: {
  children: React.ReactNode;
  completionPercent?: number;
}) {
  const { userId } = useSession();

  useEffect(() => {
    void registerServiceWorker();
    getEcho();
  }, []);

  useEffect(() => {
    const onAuthChange = () => {
      refreshEchoAuth();
      getEcho();
    };
    window.addEventListener(AUTH_CHANGED_EVENT, onAuthChange);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChange);
  }, []);

  return (
    <NotificationProvider userId={userId}>
      <ChatRealtimeProvider userId={userId}>
        <PresenceProvider userId={userId}>
        <div className="min-h-screen bg-canvas">
          <NotificationToasts />
          <EmailVerificationBanner />
          <header className="sticky top-0 z-40 glass-panel border-b border-accent-soft/50">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
              <Logo href="/" />
              <AppNavLinks className="hidden gap-6 md:flex" />
              <div className="flex items-center gap-3">
                <NotificationBell />
                <ThemeToggle className="hidden sm:flex" />
                {completionPercent !== undefined && (
                  <span className="hidden text-xs text-ink-muted sm:inline">
                    Profile {completionPercent}%
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="text-sm text-ink-muted hover:text-ink"
                >
                  Sign out
                </button>
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
        </div>
        </PresenceProvider>
      </ChatRealtimeProvider>
    </NotificationProvider>
  );
}

export function AppShell(props: {
  children: React.ReactNode;
  completionPercent?: number;
}) {
  return (
    <SessionProvider>
      <AppShellInner {...props} />
    </SessionProvider>
  );
}
