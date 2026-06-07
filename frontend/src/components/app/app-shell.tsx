"use client";

import { useEffect, useState } from "react";
import { signOut } from "@/lib/auth";
import { api } from "@/lib/api";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AppNavLinks } from "@/components/navigation/app-nav-links";
import { NotificationToasts } from "@/components/app/notification-toasts";
import { useUserNotifications } from "@/hooks/use-user-notifications";

export function AppShell({
  children,
  completionPercent,
}: {
  children: React.ReactNode;
  completionPercent?: number;
}) {
  const [userId, setUserId] = useState<number>();
  const { notifications, dismiss } = useUserNotifications(userId);

  useEffect(() => {
    api.getProfile().then((r) => setUserId(r.data.user.id)).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-canvas">
      <NotificationToasts notifications={notifications} onDismiss={dismiss} />
      <header className="sticky top-0 z-40 glass-panel border-b border-accent-soft/50">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Logo href="/" />
          <AppNavLinks className="hidden gap-6 md:flex" />
          <div className="flex items-center gap-3">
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
  );
}
