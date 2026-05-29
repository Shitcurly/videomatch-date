"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AppNavLinks } from "@/components/navigation/app-nav-links";
import { useAuthSession } from "@/hooks/use-auth-session";
import { signOut } from "@/lib/auth";
import {
  MARKETING_HEADER_NAV,
  resolveMarketingHref,
} from "@/lib/marketing-nav";

export function SiteHeader() {
  const pathname = usePathname();
  const { ready, authed } = useAuthSession();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showAuthed = ready && authed;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled ? "glass-panel py-3 shadow-[var(--shadow-soft)]" : "bg-transparent py-5",
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6">
        <Logo href="/" priority />

        {showAuthed ? (
          <AppNavLinks className="hidden items-center gap-6 md:flex" />
        ) : (
          <nav className="hidden items-center gap-8 md:flex">
            {MARKETING_HEADER_NAV.map((item) => (
              <Link
                key={item.hash}
                href={resolveMarketingHref(pathname, item)}
                className="text-sm text-ink-muted transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          {showAuthed ? (
            <>
              <Link href="/dashboard">
                <Button size="sm">Open atelier</Button>
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                className="text-sm text-ink-muted hover:text-ink"
              >
                Sign out
              </button>
            </>
          ) : ready ? (
            <>
              <Link href="/login" className="text-sm text-ink-muted hover:text-ink">
                Sign in
              </Link>
              <Link href="/register">
                <Button size="sm">Begin your introduction</Button>
              </Link>
            </>
          ) : (
            <span className="h-9 w-32" aria-hidden />
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="text-ink"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="glass-panel mx-4 mt-2 rounded-2xl p-6 md:hidden">
          {showAuthed ? (
            <AppNavLinks
              className="flex flex-col gap-4"
              linkClassName="text-ink"
              onNavigate={() => setOpen(false)}
            />
          ) : (
            <nav className="flex flex-col gap-4">
              {MARKETING_HEADER_NAV.map((item) => (
                <Link
                  key={item.hash}
                  href={resolveMarketingHref(pathname, item)}
                  className="text-ink"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
          <div className="mt-4 flex flex-col gap-3 border-t border-accent-soft/60 pt-4">
            {showAuthed ? (
              <>
                <Link href="/dashboard" onClick={() => setOpen(false)}>
                  <Button className="w-full">Open atelier</Button>
                </Link>
                <button
                  type="button"
                  className="text-left text-sm text-ink-muted hover:text-ink"
                  onClick={() => {
                    setOpen(false);
                    void signOut();
                  }}
                >
                  Sign out
                </button>
              </>
            ) : ready ? (
              <>
                <Link href="/login" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
                <Link href="/register" onClick={() => setOpen(false)}>
                  <Button className="w-full">Begin your introduction</Button>
                </Link>
              </>
            ) : null}
          </div>
        </div>
      )}
    </header>
  );
}
