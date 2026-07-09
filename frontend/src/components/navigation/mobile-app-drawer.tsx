"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AppNavLinks } from "@/components/navigation/app-nav-links";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Badge } from "@/components/ui/badge";
import { signOut } from "@/lib/auth";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media-url";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

type MobileAppDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  completionPercent?: number;
  messageUnread?: number;
};

export function MobileAppDrawer({
  open,
  onOpenChange,
  completionPercent,
  messageUnread = 0,
}: MobileAppDrawerProps) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const { user } = useSession();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  useEffect(() => {
    if (!user) return;
    api
      .getProfile()
      .then((r) => setAvatarUrl(r.data.profile?.avatar_url ?? null))
      .catch(() => setAvatarUrl(null));
  }, [user?.id]);

  useEffect(() => {
    if (!open) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  const displayName = user?.first_name?.trim() || user?.name || "Account";

  return (
    <>
      <button
        type="button"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-accent-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
        onClick={() => onOpenChange(!open)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="app-mobile-drawer"
      >
        {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="presentation">
          <button
            type="button"
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
            aria-label="Close menu"
            onClick={() => onOpenChange(false)}
          />
          <div
            id="app-mobile-drawer"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="App navigation"
            className="absolute inset-y-0 right-0 flex w-[min(100%,20rem)] flex-col glass-panel border-l border-accent-soft/60 shadow-[var(--shadow-lift)] safe-area-inset-r"
          >
            {user && (
              <div className="border-b border-accent-soft/50 px-4 py-4">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    src={mediaUrl(avatarUrl)}
                    name={displayName}
                    size="md"
                    online
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{displayName}</p>
                    <p className="truncate text-xs text-ink-muted">{user.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge
                        variant={user.membership_tier === "atelier" ? "accent" : "muted"}
                      >
                        {user.membership_tier_label}
                      </Badge>
                      {messageUnread > 0 && (
                        <Badge variant="muted">{messageUnread} unread</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-b border-accent-soft/50 px-4 py-3">
              <p className="font-display text-lg text-ink">Menu</p>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                aria-label="Close menu"
              >
                <X size={20} aria-hidden />
              </button>
            </div>

            <div className="scrollbar-none flex-1 overflow-y-auto px-4 py-4">
              <AppNavLinks
                className="flex flex-col gap-1"
                linkClassName="min-h-11 rounded-xl px-3 py-2.5 text-base"
                onNavigate={() => onOpenChange(false)}
              />
            </div>

            <div className="space-y-3 border-t border-accent-soft/50 px-4 py-4 safe-area-inset-b">
              {completionPercent !== undefined && (
                <p className="text-xs text-ink-muted">Profile {completionPercent}% complete</p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-sm text-ink-muted">Theme</span>
                <ThemeToggle />
              </div>
              <Link
                href="/profile"
                onClick={() => onOpenChange(false)}
                className="flex min-h-11 w-full items-center rounded-xl px-3 text-sm text-ink hover:bg-accent-soft/40"
              >
                View profile
              </Link>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  void signOut();
                }}
                className={cn(
                  "flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm text-ink-muted",
                  "hover:bg-accent-soft/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                )}
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
