"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clearToken } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/brand";

const nav = [
  { href: "/dashboard", label: "Atelier" },
  { href: "/discover", label: "Discover" },
  { href: "/messages", label: "Messages" },
  { href: "/salons", label: "Salons" },
  { href: "/bookings", label: "Bookings" },
  { href: "/profile", label: "Profile" },
];

export function AppShell({
  children,
  completionPercent,
}: {
  children: React.ReactNode;
  completionPercent?: number;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 glass-panel border-b border-accent-soft/50">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/dashboard" className="font-display text-2xl text-ink">
            {APP_NAME}
          </Link>
          <nav className="hidden gap-6 md:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-sm transition-colors",
                  pathname === item.href || pathname.startsWith(item.href + "/")
                    ? "text-ink font-medium"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            {completionPercent !== undefined && (
              <span className="hidden text-xs text-ink-muted sm:inline">
                Profile {completionPercent}%
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                clearToken();
                window.location.href = "/login";
              }}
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
