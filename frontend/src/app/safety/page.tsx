import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  Users,
  ShieldCheck,
  Flag,
  UserX,
  EyeOff,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Safety — ${APP_NAME}`,
  description:
    "How VideoMatch keeps connection emotionally safe: a verification ladder, privacy by design, moderated themed events, and easy reporting and blocking.",
};

const pillars = [
  {
    icon: CheckCircle2,
    title: "Verification ladder",
    description:
      "Email, phone, and optional photo liveness checks build trust step by step — so the people in a themed event are really who they say they are.",
  },
  {
    icon: Lock,
    title: "Privacy by design",
    description:
      "You control AI personalization and exactly what appears on your profile. Your data is never sold, and sensitive details stay private until you choose to share them.",
  },
  {
    icon: Users,
    title: "Moderated themed events",
    description:
      "Every themed event follows clear community guidelines, with a moderation team and reporting that is always three taps away.",
  },
];

const tools = [
  {
    icon: UserX,
    title: "Block instantly",
    description:
      "Block anyone at any time. They lose access to your profile, reels, and any way to reach you — no confrontation required.",
  },
  {
    icon: Flag,
    title: "Report in three taps",
    description:
      "Flag a message, profile, or behavior directly from the chat and video suite. Reports go straight to our moderation team.",
  },
  {
    icon: EyeOff,
    title: "You decide what's shown",
    description:
      "Granular controls let you manage what's visible and how AI personalization uses your activity.",
  },
  {
    icon: ShieldCheck,
    title: "Safe video moments",
    description:
      "Private video only unlocks on mutual interest — never cold, never forced — with safety controls available throughout the call.",
  },
];

const guidelines = [
  "Be genuine — represent yourself honestly in reels, photos, and conversation.",
  "Be respectful — no harassment, hate speech, or pressure of any kind.",
  "Protect privacy — never share someone else's personal details without consent.",
  "Keep it consensual — every interaction should be welcome on both sides.",
];

export default function SafetyPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <section className="mx-auto max-w-3xl px-6 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Trust &amp; safety
          </p>
          <h1 className="font-display mt-4 text-4xl text-ink md:text-5xl">
            Built for emotional safety
          </h1>
          <p className="mt-6 text-lg text-ink-muted leading-relaxed">
            Meeting someone new should feel exciting, not risky. {APP_NAME} is designed so
            that verification, privacy, and moderation work quietly in the background —
            giving you space to focus on the connection.
          </p>
        </section>

        <section className="mx-auto mt-20 max-w-6xl px-6">
          <div className="grid gap-6 md:grid-cols-3">
            {pillars.map((pillar) => (
              <GlassPanel key={pillar.title} className="p-8 text-center md:text-left">
                <pillar.icon
                  className="mx-auto md:mx-0 text-sage"
                  size={32}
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

        <section className="mx-auto mt-20 max-w-6xl px-6">
          <p className="text-center text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Tools in your hands
          </p>
          <h2 className="font-display mt-4 text-center text-3xl text-ink md:text-4xl">
            You&apos;re always in control
          </h2>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {tools.map((tool) => (
              <GlassPanel key={tool.title} className="flex gap-5 p-8">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <tool.icon size={20} strokeWidth={1.5} />
                </span>
                <div>
                  <h3 className="font-display text-lg text-ink">{tool.title}</h3>
                  <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              </GlassPanel>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-20 max-w-4xl px-6">
          <GlassPanel className="p-8 md:p-12">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Sparkles size={20} strokeWidth={1.5} />
              </span>
              <div>
                <h2 className="font-display text-2xl text-ink">Community guidelines</h2>
                <p className="mt-2 text-ink-muted leading-relaxed">
                  A few simple commitments keep {APP_NAME} welcoming for everyone.
                </p>
              </div>
            </div>
            <ul className="mt-8 space-y-4">
              {guidelines.map((rule) => (
                <li key={rule} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 shrink-0 text-sage"
                    size={20}
                    strokeWidth={1.5}
                  />
                  <span className="text-ink-muted leading-relaxed">{rule}</span>
                </li>
              ))}
            </ul>
          </GlassPanel>
        </section>

        <section className="mx-auto mt-20 max-w-3xl px-6 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Need help now?
          </p>
          <h2 className="font-display mt-4 text-2xl text-ink md:text-3xl">
            If something doesn&apos;t feel right, tell us
          </h2>
          <p className="mt-4 text-ink-muted leading-relaxed">
            Members can raise a safety concern anytime from Settings, and our team reviews
            every report. If you&apos;re not a member yet, you can still reach us directly.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/contact">
              <Button size="lg">Contact our team</Button>
            </Link>
            <Link href="/register">
              <Button variant="secondary" size="lg">
                Join VideoMatch
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
