"use client";

import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AuthHeroPanel } from "@/components/auth/auth-hero-panel";
import { cn } from "@/lib/utils";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const tallForm = pathname === "/register";

  return (
    <div className="auth-experience grid h-full min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[minmax(0,42%)_minmax(0,1fr)]">
      <AuthHeroPanel />

      <div className="relative grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden">
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0a0908] lg:hidden" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/hero-poster.jpg"
            alt=""
            className="h-full w-full object-contain object-center"
          />
          <div className="auth-mobile-scrim absolute inset-0" />
          <div className="auth-aurora-blob auth-aurora-blob-a left-1/4 top-0" />
          <div className="auth-aurora-blob auth-aurora-blob-b right-0 bottom-0" />
        </div>

        <header
          className={cn(
            "relative z-10 flex shrink-0 items-center justify-between",
            tallForm ? "p-4 sm:p-5" : "p-5 sm:p-6",
          )}
        >
          <div className="lg:hidden">
            <Logo href="/" priority nameClassName="auth-mobile-logo" />
          </div>
          <div className="ml-auto rounded-full border border-[var(--auth-border)] bg-[var(--auth-surface)] p-1.5 backdrop-blur-md">
            <ThemeToggle />
          </div>
        </header>

        <div
          className={cn(
            "auth-main-scroll relative z-10 flex min-h-0 flex-col items-center overflow-x-hidden overflow-y-auto overscroll-contain",
            tallForm ? "justify-start px-5 py-2 sm:px-8 lg:px-10 xl:px-14" : "justify-center px-5 py-4 sm:px-8 lg:px-10 xl:px-14",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
