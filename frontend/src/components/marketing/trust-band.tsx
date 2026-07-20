import { CheckCircle2, Lock, Users } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";

const items = [
  {
    icon: CheckCircle2,
    title: "Verification ladder",
    description: "Email, phone, and optional photo liveness before themed events.",
  },
  {
    icon: Lock,
    title: "Privacy by design",
    description: "You control AI personalization and what appears on your profile.",
  },
  {
    icon: Users,
    title: "Moderated themed events",
    description: "Community guidelines and reporting in three taps.",
  },
];

export function TrustBand() {
  return (
    <section id="trust" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <p className="text-center text-sm font-medium uppercase tracking-[0.2em] text-accent">
          Trust & safety
        </p>
        <h2 className="font-display mt-4 text-center text-3xl text-ink md:text-4xl">
          Built for emotional safety
        </h2>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {items.map((item) => (
            <GlassPanel key={item.title} className="p-8 text-center md:text-left">
              <item.icon className="mx-auto md:mx-0 text-sage" size={32} strokeWidth={1.5} />
              <h3 className="font-display mt-4 text-lg text-ink">{item.title}</h3>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                {item.description}
              </p>
            </GlassPanel>
          ))}
        </div>
      </div>
    </section>
  );
}
