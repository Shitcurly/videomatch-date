import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles, Video, Shield, HeartHandshake, Compass, Gem } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `About — ${APP_NAME}`,
  description:
    "Why VideoMatch exists: a calmer, video-first way to meet people, built on authenticity, intention, and emotional safety.",
};

const values = [
  {
    icon: Video,
    title: "Presence over performance",
    description:
      "Intro reels and voice snapshots let personality lead. No curated highlight reels — just the real you.",
  },
  {
    icon: Compass,
    title: "Intention over volume",
    description:
      "A few thoughtful introductions each week beats infinite swiping. Quality is the whole point.",
  },
  {
    icon: Shield,
    title: "Safety by design",
    description:
      "Verification, moderation, and privacy controls are built in from day one — not bolted on later.",
  },
  {
    icon: HeartHandshake,
    title: "Graceful endings",
    description:
      "Not every match is a match. We design for kind closure, not ghosting or awkward silence.",
  },
];

const pillars = [
  {
    icon: Sparkles,
    title: "Curated",
    description: "Thoughtful introductions, not an endless feed.",
  },
  {
    icon: Video,
    title: "Video-first",
    description: "Warmth and chemistry come through on screen, not in a static grid.",
  },
  {
    icon: Gem,
    title: "Premium",
    description: "A considered experience for people who take connection seriously.",
  },
];

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <section className="mx-auto max-w-3xl px-6 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Our story
          </p>
          <h1 className="font-display mt-4 text-4xl text-ink md:text-5xl">
            Connection, not consumption
          </h1>
          <p className="mt-6 text-lg text-ink-muted leading-relaxed">
            {APP_NAME} began with a simple frustration: dating apps had turned meeting
            people into a game of endless swiping. We wanted something calmer, more human,
            and more honest — a place where presence replaces performance.
          </p>
        </section>

        <section className="mx-auto mt-20 max-w-4xl px-6">
          <GlassPanel className="p-8 md:p-12">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
              Why we built it
            </p>
            <h2 className="font-display mt-4 text-2xl text-ink md:text-3xl">
              Video-first, because chemistry lives in the moment
            </h2>
            <div className="mt-6 space-y-4 text-ink-muted leading-relaxed">
              <p>
                Photos flatten people. A single frame can&apos;t carry a laugh, a pause, or
                the way someone tells a story. We put short intro reels and themed live
                salons at the center so you meet people in context — with warmth and
                personality intact — before a private video moment.
              </p>
              <p>
                The result is fewer, better introductions. Less scrolling, more meeting.
                Instead of optimizing for time-on-app, we optimize for the conversations
                that actually matter.
              </p>
            </div>
          </GlassPanel>
        </section>

        <section className="mx-auto mt-20 max-w-6xl px-6">
          <p className="text-center text-sm font-medium uppercase tracking-[0.2em] text-accent">
            What we believe
          </p>
          <h2 className="font-display mt-4 text-center text-3xl text-ink md:text-4xl">
            The principles behind every decision
          </h2>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {values.map((value) => (
              <GlassPanel key={value.title} className="p-8">
                <value.icon className="text-accent" size={28} strokeWidth={1.5} />
                <h3 className="font-display mt-5 text-xl text-ink">{value.title}</h3>
                <p className="mt-3 text-ink-muted leading-relaxed">{value.description}</p>
              </GlassPanel>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-20 max-w-6xl px-6">
          <div className="grid gap-6 md:grid-cols-3">
            {pillars.map((pillar) => (
              <GlassPanel key={pillar.title} className="p-8 text-center md:text-left">
                <pillar.icon
                  className="mx-auto md:mx-0 text-sage"
                  size={26}
                  strokeWidth={1.5}
                />
                <h3 className="font-display mt-4 text-lg text-ink">{pillar.title}</h3>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                  {pillar.description}
                </p>
              </GlassPanel>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-20 max-w-3xl px-6 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Where we are
          </p>
          <h2 className="font-display mt-4 text-2xl text-ink md:text-3xl">
            Made with care in Tampa, Florida
          </h2>
          <p className="mt-4 text-ink-muted leading-relaxed">
            We&apos;re a small team building for people who want meeting someone to feel
            considered again. Have a question or an idea? We&apos;d love to hear it.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register">
              <Button size="lg">Begin your introduction</Button>
            </Link>
            <Link href="/contact">
              <Button variant="secondary" size="lg">
                Contact us
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
