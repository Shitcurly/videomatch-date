"use client";

import type { ReactNode } from "react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { AppShell } from "@/components/app/app-shell";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";

type PublicOrAppShellProps = {
  children: ReactNode;
  /** Guest layout main content width */
  guestMaxWidth?: "6xl" | "4xl";
  guestClassName?: string;
};

/**
 * Renders guest marketing chrome or AppShell based on auth — but only after
 * the client auth flag is read, so SSR and the first client paint match.
 */
export function PublicOrAppShell({
  children,
  guestMaxWidth = "6xl",
  guestClassName,
}: PublicOrAppShellProps) {
  const { ready, authed } = useAuthSession();

  if (ready && authed) {
    return <AppShell>{children}</AppShell>;
  }

  const maxClass = guestMaxWidth === "4xl" ? "max-w-4xl" : "max-w-6xl";

  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <div className={cn("mx-auto px-6", maxClass, guestClassName)}>
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
