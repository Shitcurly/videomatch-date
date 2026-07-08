import type { Metadata } from "next";
import Link from "next/link";
import { Mail, LifeBuoy, ShieldCheck, MapPin } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Contact — ${APP_NAME}`,
  description: `Get in touch with the ${APP_NAME} team — support, safety, and general enquiries.`,
};

const channels = [
  {
    icon: Mail,
    title: "General enquiries",
    body: "Questions about VideoMatch, partnerships, or press.",
    action: { label: "hello@videomatch.date", href: "mailto:hello@videomatch.date" },
  },
  {
    icon: LifeBuoy,
    title: "Member support",
    body: "Signed in? Open a support ticket and our team will follow up.",
    action: { label: "Open support", href: "/settings" },
  },
  {
    icon: ShieldCheck,
    title: "Safety & trust",
    body: "Report an urgent safety concern or a policy violation.",
    action: { label: "safety@videomatch.date", href: "mailto:safety@videomatch.date" },
  },
];

export default function ContactPage() {
  return (
    <MarketingPage
      eyebrow="Contact"
      title="Get in touch"
      intro="We'd love to hear from you. Pick the channel that fits and we'll get back to you as soon as we can."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {channels.map((c) => (
          <GlassPanel key={c.title} className="flex flex-col p-6">
            <c.icon className="text-accent" size={24} strokeWidth={1.5} />
            <h2 className="font-display mt-4 text-lg text-ink">{c.title}</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{c.body}</p>
            <Link
              href={c.action.href}
              className="mt-4 text-sm font-medium text-accent hover:underline"
            >
              {c.action.label} →
            </Link>
          </GlassPanel>
        ))}
      </div>

      <GlassPanel className="flex items-start gap-3 p-6">
        <MapPin className="mt-0.5 text-accent" size={20} strokeWidth={1.5} />
        <div>
          <h2 className="font-display text-lg text-ink">Where we are</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {APP_NAME} · Tampa, Florida, USA
          </p>
        </div>
      </GlassPanel>
    </MarketingPage>
  );
}
