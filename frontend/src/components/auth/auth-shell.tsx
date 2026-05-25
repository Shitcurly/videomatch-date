"use client";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AuthHeroPanel } from "@/components/auth/auth-hero-panel";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-experience min-h-screen lg:grid lg:grid-cols-2">
      <AuthHeroPanel />

      <div className="relative flex min-h-screen flex-col">
        <div className="pointer-events-none absolute inset-0 overflow-hidden lg:hidden" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/hero-poster.jpg"
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="auth-mobile-scrim absolute inset-0" />
          <div className="auth-aurora-blob auth-aurora-blob-a left-1/4 top-0" />
          <div className="auth-aurora-blob auth-aurora-blob-b right-0 bottom-0" />
        </div>

        <header className="relative z-10 flex items-center justify-between p-5 sm:p-6">
          <div className="lg:hidden">
            <Logo href="/" priority nameClassName="auth-mobile-logo" />
          </div>
          <div className="ml-auto rounded-full border border-[var(--auth-border)] bg-[var(--auth-surface)] p-1.5 backdrop-blur-md">
            <ThemeToggle />
          </div>
        </header>

        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8 lg:px-10 xl:px-14">
          {children}
        </main>
      </div>
    </div>
  );
}
