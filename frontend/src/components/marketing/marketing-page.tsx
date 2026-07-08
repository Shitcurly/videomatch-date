import type { ReactNode } from "react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

/** Shared shell for public marketing/content pages (About, Safety, Contact, …). */
export function MarketingPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main className="pt-32 pb-24 md:pt-40">
        <div className="mx-auto max-w-3xl px-6">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            {eyebrow}
          </p>
          <h1 className="font-display mt-4 text-4xl text-ink md:text-5xl">{title}</h1>
          {intro && (
            <p className="mt-6 text-lg leading-relaxed text-ink-muted">{intro}</p>
          )}
          <div className="mt-12 space-y-6">{children}</div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
