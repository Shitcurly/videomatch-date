import type { Metadata } from "next";
import { ShieldCheck, EyeOff, Flag, Video, Lock } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Safety — ${APP_NAME}`,
  description:
    "How VideoMatch keeps members safe: verification, moderation, blocking, reporting, and video-first connection.",
};

const protections = [
  {
    icon: ShieldCheck,
    title: "Verified members",
    body: "Photo and profile review help confirm the people you meet are real — reducing fake accounts and catfishing.",
  },
  {
    icon: Video,
    title: "Video-first by design",
    body: "Intro reels and live salons let you see and hear someone before you ever share personal details.",
  },
  {
    icon: EyeOff,
    title: "Block anytime",
    body: "Block someone in one tap and they immediately disappear from your introductions, salons, and messages.",
  },
  {
    icon: Flag,
    title: "Report concerns",
    body: "Flag a profile, photo, or message and our moderation team reviews every report promptly.",
  },
  {
    icon: Lock,
    title: "Your data, protected",
    body: "Connections are private, media is moderated before others see it, and you control what you share.",
  },
];

export default function SafetyPage() {
  return (
    <MarketingPage
      eyebrow="Safety"
      title="Your safety comes first"
      intro={`${APP_NAME} is built so you can meet new people with confidence. Safety isn't a feature we added later — it's part of how the product works, from verification to moderation to the controls in your hands.`}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {protections.map((p) => (
          <GlassPanel key={p.title} className="p-6">
            <p.icon className="text-accent" size={24} strokeWidth={1.5} />
            <h2 className="font-display mt-4 text-lg text-ink">{p.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{p.body}</p>
          </GlassPanel>
        ))}
      </div>

      <GlassPanel className="p-6">
        <h2 className="font-display text-lg text-ink">Meeting in person</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-muted">
          <li>• Video chat inside a salon before meeting offline.</li>
          <li>• Meet in public for the first time and tell a friend your plans.</li>
          <li>• Never send money or share financial information with a match.</li>
          <li>• Trust your instincts — if something feels off, block and report.</li>
        </ul>
      </GlassPanel>

      <p className="leading-relaxed text-ink-muted">
        Need to report an urgent safety concern? Reach us at{" "}
        <a href="mailto:safety@videomatch.date" className="text-accent hover:underline">
          safety@videomatch.date
        </a>
        .
      </p>
    </MarketingPage>
  );
}
