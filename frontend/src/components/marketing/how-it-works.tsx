"use client";

import { motion } from "framer-motion";
import { MediaImage } from "@/components/marketing/media-image";

const steps = [
  {
    number: "01",
    title: "Record your intro reel",
    description:
      "Guided 90-second prompts help you show up as yourself — warm, clear, memorable.",
    image: "/media/step-reel.jpg",
  },
  {
    number: "02",
    title: "Join a themed event",
    description:
      "Faith, culture, lifestyle, or life chapter — meet people in context, not cold profiles.",
    image: "/media/step-themed-event.jpg",
  },
  {
    number: "03",
    title: "Open a private moment",
    description:
      "Mutual interest unlocks a live video suite. No ghosting scripts — just graceful closure.",
    image: "/media/step-moment.jpg",
  },
];

function StepImage({ src, alt }: { src: string; alt: string }) {
  return <MediaImage src={src} alt={alt} />;
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-section-alt py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
          How it works
        </p>
        <h2 className="font-display mt-4 text-3xl text-ink md:text-4xl">
          Three acts of intentional connection
        </h2>

        <div className="mt-16 space-y-20">
          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              className={`flex flex-col gap-10 md:flex-row md:items-center ${
                i % 2 === 1 ? "md:flex-row-reverse" : ""
              }`}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6 }}
            >
              <div className="flex-1">
                <span className="font-display text-5xl text-accent/80">{step.number}</span>
                <h3 className="font-display mt-2 text-2xl text-ink">{step.title}</h3>
                <p className="mt-4 max-w-md text-ink-muted leading-relaxed">
                  {step.description}
                </p>
              </div>
              <div className="flex-1">
                <StepImage src={step.image} alt={step.title} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
