"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut } from "@/lib/auth";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AppNavLinks } from "@/components/navigation/app-nav-links";
import { MobileAppDrawer } from "@/components/navigation/mobile-app-drawer";
import { MobileBottomNav } from "@/components/navigation/mobile-bottom-nav";
import { NotificationBell } from "@/components/app/notification-bell";
import { NotificationToasts } from "@/components/app/notification-toasts";
import { NotificationProvider } from "@/providers/notification-provider";
import { EmailVerificationBanner } from "@/components/app/email-verification-banner";
import { registerServiceWorker } from "@/lib/push";
import { ChatRealtimeProvider } from "@/providers/chat-realtime-provider";
import { PresenceProvider } from "@/providers/presence-provider";
import { SessionProvider, useSession } from "@/providers/session-provider";
import { AUTH_CHANGED_EVENT, isAuthenticated } from "@/lib/auth";
import { disconnectEcho, getEcho, refreshEchoAuth } from "@/lib/echo";
import { flushPendingListeners } from "@/lib/echo-subscriptions";
import { useInboxSearchHotkey } from "@/hooks/use-inbox-search-hotkey";
import { cn } from "@/lib/utils";

function useHideMobileBottomNav(): boolean {
  const pathname = usePathname();
  return /^\/messages\/\d+/.test(pathname);
}

function AppShellInner({
  children,
  completionPercent,
}: {
  children: React.ReactNode;
  completionPercent?: number;
}) {
  const { userId } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const hideBottomNav = useHideMobileBottomNav();
  useInboxSearchHotkey();

  useEffect(() => {
    void registerServiceWorker();
  }, []);

  useEffect(() => {
    if (userId && isAuthenticated()) {
      getEcho();
    }
  }, [userId]);

  useEffect(() => {
    const onAuthChange = () => {
      if (isAuthenticated()) {
        refreshEchoAuth();
        getEcho();
      } else {
        disconnectEcho();
      }
    };
    window.addEventListener(AUTH_CHANGED_EVENT, onAuthChange);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChange);
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible" || !isAuthenticated()) return;
      getEcho();
      flushPendingListeners();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return (
    <NotificationProvider userId={userId}>
      <ChatRealtimeProvider userId={userId}>
        <PresenceProvider userId={userId}>
          <div className="flex min-h-dvh flex-col bg-canvas">
            <NotificationToasts />
            <EmailVerificationBanner />
            <header className="sticky top-0 z-40 glass-panel border-b border-accent-soft/50 safe-area-inset-t">
              <div className="app-container flex items-center justify-between gap-3 py-3 sm:py-4">
                <Logo href="/" />
                <AppNavLinks className="hidden items-center gap-6 md:flex" />
                <div className="flex items-center gap-1 sm:gap-2">
                  <NotificationBell />
                  <ThemeToggle className="hidden sm:flex" />
                  {completionPercent !== undefined && (
                    <span className="hidden text-xs text-ink-muted md:inline">
                      Profile {completionPercent}%
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="hidden min-h-11 items-center px-2 text-sm text-ink-muted hover:text-ink md:inline-flex"
                  >
                    Sign out
                  </button>
                  <MobileAppDrawer
                    open={menuOpen}
                    onOpenChange={setMenuOpen}
                    completionPercent={completionPercent}
                  />
                </div>
              </div>
            </header>

            <main
              className={cn(
                "app-container flex-1 py-6 sm:py-8 lg:py-10",
                !hideBottomNav && "pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-8",
              )}
            >
              {children}
            </main>

            {!hideBottomNav && (
              <MobileBottomNav className="fixed inset-x-0 bottom-0 z-40 md:hidden" />
            )}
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
