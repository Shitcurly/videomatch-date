"use client";

import { motion } from "framer-motion";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Sparkles, Shield, Video } from "lucide-react";

const pillars = [
  {
    icon: Video,
    title: "Authentic",
    description:
      "Intro reels and voice snapshots put personality first — not performative photos.",
  },
  {
    icon: Sparkles,
    title: "Curated",
    description:
      "A few thoughtful introductions each week. Quality over endless scrolling.",
  },
  {
    icon: Shield,
    title: "Live",
    description:
      "Themed events create natural context before a private video moment.",
  },
];

export function Philosophy() {
  return (
    <section id="philosophy" className="relative -mt-2 py-16 sm:py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <p className="text-center text-sm font-medium uppercase tracking-[0.2em] text-accent">
          Philosophy
        </p>
        <h2 className="font-display mt-3 text-center text-3xl text-ink md:mt-4 md:text-4xl">
          Connection, not consumption
        </h2>

        <div className="mt-10 grid gap-5 md:mt-14 md:grid-cols-3 md:gap-6">
          {pillars.map((pillar, i) => (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <GlassPanel className="h-full p-8 transition-shadow hover:shadow-[var(--shadow-lift)]">
                <pillar.icon className="text-accent" size={28} strokeWidth={1.5} />
                <h3 className="font-display mt-6 text-xl text-ink">{pillar.title}</h3>
                <p className="mt-3 text-ink-muted leading-relaxed">
                  {pillar.description}
                </p>
              </GlassPanel>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
