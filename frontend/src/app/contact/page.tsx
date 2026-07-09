import type { Metadata } from "next";
import Link from "next/link";
import { Mail, LifeBuoy, ShieldAlert, Newspaper, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Contact — ${APP_NAME}`,
  description:
    "Get in touch with the VideoMatch team — general questions, member support, safety concerns, and press enquiries.",
};

const channels = [
  {
    icon: Mail,
    title: "General enquiries",
    description: "Questions about VideoMatch, partnerships, or anything else.",
    action: "hello@videomatch.com",
    href: "mailto:hello@videomatch.com",
  },
  {
    icon: ShieldAlert,
    title: "Safety concerns",
    description: "Report a safety issue or something that doesn't feel right.",
    action: "safety@videomatch.com",
    href: "mailto:safety@videomatch.com",
  },
  {
    icon: Newspaper,
    title: "Press & media",
    description: "Interviews, brand assets, and media requests.",
    action: "press@videomatch.com",
    href: "mailto:press@videomatch.com",
  },
];

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <section className="mx-auto max-w-3xl px-6 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Get in touch
          </p>
          <h1 className="font-display mt-4 text-4xl text-ink md:text-5xl">
            We&apos;d love to hear from you
          </h1>
          <p className="mt-6 text-lg text-ink-muted leading-relaxed">
            Whether you have a question, a suggestion, or just want to say hello, there&apos;s
            a way to reach the {APP_NAME} team below.
          </p>
        </section>

        <section className="mx-auto mt-16 max-w-5xl px-6">
          <GlassPanel className="flex flex-col items-start gap-5 p-8 md:flex-row md:items-center md:justify-between md:p-10">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <LifeBuoy size={20} strokeWidth={1.5} />
              </span>
              <div>
                <h2 className="font-display text-xl text-ink">Already a member?</h2>
                <p className="mt-1 text-sm text-ink-muted leading-relaxed">
                  The fastest way to get help with your account, billing, or a safety issue
                  is through in-app support — you&apos;ll get a notification the moment we
                  reply.
                </p>
              </div>
            </div>
            <Link href="/settings" className="shrink-0">
              <Button>Open support</Button>
            </Link>
          </GlassPanel>
        </section>

        <section className="mx-auto mt-8 max-w-5xl px-6">
          <div className="grid gap-6 md:grid-cols-3">
            {channels.map((channel) => (
              <GlassPanel key={channel.title} className="flex flex-col p-8">
                <channel.icon className="text-accent" size={26} strokeWidth={1.5} />
                <h3 className="font-display mt-5 text-lg text-ink">{channel.title}</h3>
                <p className="mt-2 flex-1 text-sm text-ink-muted leading-relaxed">
                  {channel.description}
                </p>
                <a
                  href={channel.href}
                  className="mt-5 text-sm font-medium text-accent transition-colors hover:text-ink"
                >
                  {channel.action}
                </a>
              </GlassPanel>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-16 max-w-3xl px-6">
          <GlassPanel className="flex items-center gap-4 p-8">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              <MapPin size={20} strokeWidth={1.5} />
            </span>
            <div>
              <h2 className="font-display text-lg text-ink">Where we are</h2>
              <p className="mt-1 text-sm text-ink-muted leading-relaxed">
                {APP_NAME} — Tampa, Florida, United States
              </p>
            </div>
          </GlassPanel>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
