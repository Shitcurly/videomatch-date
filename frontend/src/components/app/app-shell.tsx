"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AppNavLinks } from "@/components/navigation/app-nav-links";
import { MobileAppDrawer } from "@/components/navigation/mobile-app-drawer";
import { MobileBottomNav } from "@/components/navigation/mobile-bottom-nav";
import { UserMenu } from "@/components/navigation/user-menu";
import { NotificationBell } from "@/components/app/notification-bell";
import { NotificationToasts } from "@/components/app/notification-toasts";
import { NotificationProvider } from "@/providers/notification-provider";
import { EmailVerificationBanner } from "@/components/app/email-verification-banner";
import { AppTodayEventsBar } from "@/components/app/app-today-events-bar";
import { registerServiceWorker, subscribeToPush } from "@/lib/push";
import { ChatRealtimeProvider } from "@/providers/chat-realtime-provider";
import { PresenceProvider } from "@/providers/presence-provider";
import { SessionProvider, useSession } from "@/providers/session-provider";
import { MessagesProvider, useUnreadMessageCount } from "@/providers/messages-context";
import { AUTH_CHANGED_EVENT, isAuthenticated } from "@/lib/auth";
import { disconnectEcho, getEcho, refreshEchoAuth } from "@/lib/echo";
import { flushPendingListeners } from "@/lib/echo-subscriptions";
import { useInboxSearchHotkey } from "@/hooks/use-inbox-search-hotkey";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

// Lets a shell mounted higher in the tree (e.g. the (app) layout) advertise
// itself so any nested <AppShell> a page renders becomes a transparent
// pass-through instead of a second header. `setCompletion` is stable, so the
// header updating its value never re-renders nested pages.
type AppShellContextValue = {
  mounted: boolean;
  setCompletion: (percent: number | undefined) => void;
};

const AppShellContext = createContext<AppShellContextValue>({
  mounted: false,
  setCompletion: () => {},
});

function useHideMobileBottomNav(): boolean {
  const pathname = usePathname();
  return /^\/messages\/\d+/.test(pathname);
}

function useThemedEventsBrowseLayout(): boolean {
  const pathname = usePathname();
  return pathname === "/themed-events";
}

/**
 * Move focus to the main region on client navigation. With the persistent
 * shell, <main> swaps content without remounting, so without this a screen
 * reader or keyboard user gets no signal that the page changed (WCAG 2.4.3).
 * Skips the initial load so we don't steal focus on first paint.
 */
function useRouteFocus(pathname: string): void {
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [pathname]);
}

function NestedShell({
  children,
  completionPercent,
}: {
  children: ReactNode;
  completionPercent?: number;
}) {
  const { setCompletion } = useContext(AppShellContext);

  useEffect(() => {
    setCompletion(completionPercent);
    return () => setCompletion(undefined);
  }, [completionPercent, setCompletion]);

  return <>{children}</>;
}

function AppShellChrome({
  children,
  completion,
}: {
  children: ReactNode;
  completion: number | undefined;
}) {
  const { userId } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const messageUnread = useUnreadMessageCount();
  const [menuOpen, setMenuOpen] = useState(false);
  const hideBottomNav = useHideMobileBottomNav();
  const themedEventsBrowse = useThemedEventsBrowseLayout();
  useInboxSearchHotkey();
  useRouteFocus(pathname);

  useEffect(() => {
    void registerServiceWorker();
  }, []);

  // Keep Web Push subscribed when the user already allowed notifications.
  useEffect(() => {
    if (!userId || !isAuthenticated()) return;
    if (typeof Notification === "undefined") return;
    if (Notification.permission !== "granted") return;
    void subscribeToPush();
  }, [userId]);

  // Service worker click fallback when Client.navigate isn't available.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    function onSwMessage(event: MessageEvent) {
      const data = event.data as { type?: string; url?: string } | undefined;
      if (data?.type !== "notification-click" || !data.url) return;
      try {
        const target = new URL(data.url, window.location.origin);
        if (target.origin === window.location.origin) {
          router.push(`${target.pathname}${target.search}${target.hash}`);
        } else {
          window.location.assign(target.href);
        }
      } catch {
        window.location.assign(data.url);
      }
    }

    navigator.serviceWorker.addEventListener("message", onSwMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", onSwMessage);
  }, [router]);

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
          <div
            className={cn(
              "flex flex-col",
              "h-dvh max-h-dvh overflow-hidden",
              // Themed Events needs natural document scroll so tall cards
              // (description + reserve CTA) are never clipped mid-button.
              themedEventsBrowse
                ? "md:h-auto md:max-h-none md:min-h-dvh md:overflow-visible"
                : "md:h-auto md:max-h-none md:min-h-dvh md:overflow-visible",
            )}
          >
            <a
              href="#main-content"
              className="sr-only rounded-full focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--accent-fg,#1a1614)] focus:shadow-[var(--shadow-lift)] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              Skip to content
            </a>
            <NotificationToasts />
            <EmailVerificationBanner />
            <header className="sticky top-0 z-40 shrink-0 glass-panel border-b border-accent-soft/50 safe-area-inset-t">
              <div className="app-container flex items-center justify-between gap-3 py-3 sm:py-4">
                <Logo href="/dashboard" />
                <AppNavLinks className="hidden items-center gap-5 lg:flex xl:gap-6" />
                <div className="flex items-center gap-0.5 sm:gap-1">
                  <NotificationBell />
                  <ThemeToggle className="hidden sm:flex" />
                  <UserMenu
                    completionPercent={completion}
                    messageUnread={messageUnread}
                    className="hidden md:block"
                  />
                  <MobileAppDrawer
                    open={menuOpen}
                    onOpenChange={setMenuOpen}
                    completionPercent={completion}
                    messageUnread={messageUnread}
                  />
                </div>
              </div>
            </header>

            <main
              id="main-content"
              tabIndex={-1}
              className={cn(
                "app-container flex min-h-0 flex-1 flex-col focus:outline-none",
                themedEventsBrowse
                  ? cn(
                      "overflow-y-auto overscroll-contain scrollbar-none md:overflow-visible",
                      "py-3 sm:py-4 md:py-6",
                      !hideBottomNav &&
                        "pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-8",
                    )
                  : cn(
                      "overflow-y-auto overscroll-contain md:overflow-visible",
                      "py-3 sm:py-6 md:py-8 lg:py-10",
                      !hideBottomNav &&
                        "pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-8",
                    ),
              )}
            >
              <AppTodayEventsBar />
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

function AppShellRoot({
  children,
  completionPercent: initialCompletion,
}: {
  children: ReactNode;
  completionPercent?: number;
}) {
  const [completion, setCompletion] = useState<number | undefined>(initialCompletion);

  const chrome = useMemo<AppShellContextValue>(
    () => ({ mounted: true, setCompletion }),
    [],
  );

  return (
    <AppShellContext.Provider value={chrome}>
      <MessagesProvider>
        <AppShellChrome completion={completion}>{children}</AppShellChrome>
      </MessagesProvider>
    </AppShellContext.Provider>
  );
}

export function AppShell(props: {
  children: ReactNode;
  completionPercent?: number;
}) {
  const parent = useContext(AppShellContext);

  // Already inside a shell (the (app) layout): render children only and forward
  // any completion value to the existing header — no second chrome.
  if (parent.mounted) {
    return (
      <NestedShell completionPercent={props.completionPercent}>
        {props.children}
      </NestedShell>
    );
  }

  return (
    <SessionProvider>
      <AppShellRoot {...props} />
    </SessionProvider>
  );
}
