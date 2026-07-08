import type { Metadata } from "next";
import { GlassPanel } from "@/components/ui/glass-panel";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `About — ${APP_NAME}`,
  description:
    "Why VideoMatch puts presence before swiping — our mission for video-first, intentional dating.",
};

const values = [
  {
    title: "Presence over profiles",
    body: "Intro reels and live salons let people show up as themselves, long before a static photo grid ever could.",
  },
  {
    title: "Quality over quantity",
    body: "A few curated introductions each week — chosen for mutual fit, not an endless feed designed to keep you scrolling.",
  },
  {
    title: "Safety by design",
    body: "Verification, moderation, and member controls are built into the core experience, not bolted on afterward.",
  },
];

export default function AboutPage() {
  return (
    <MarketingPage
      eyebrow="About"
      title="Dating that feels human again"
      intro={`${APP_NAME} is a video-first dating platform built on a simple belief: real connection starts with presence, not a swipe. We bring people together through short intro reels and themed live salons, so the first impression is a person — not a filtered photo.`}
    >
      <p className="leading-relaxed text-ink-muted">
        Modern dating apps optimized for time-on-app, not time-well-spent. We wanted the
        opposite: fewer, better introductions, real faces and voices, and a path from a
        first hello to a genuine conversation that doesn&apos;t feel like work.
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        {values.map((v) => (
          <GlassPanel key={v.title} className="p-6">
            <h2 className="font-display text-lg text-ink">{v.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{v.body}</p>
          </GlassPanel>
        ))}
      </div>

      <p className="leading-relaxed text-ink-muted">
        We&apos;re a small team based in Tampa, Florida, building the dating experience we
        wished existed. This page is a work in progress — more of our story is coming soon.
      </p>
    </MarketingPage>
  );
}
