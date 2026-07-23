"use client";

import { motion } from "framer-motion";
import { Sparkles, Video, Users } from "lucide-react";
import { Logo } from "@/components/brand/logo";

const highlights = [
  { icon: Video, text: "Curated video introductions" },
  { icon: Users, text: "Themed live events" },
  { icon: Sparkles, text: "Emotionally intelligent matching" },
];

export function AuthHeroPanel() {
  return (
    <div className="relative hidden h-full min-h-0 flex-col justify-between overflow-hidden bg-[#0a0908] p-10 xl:p-14 lg:flex">
      <div className="absolute inset-0">
        {/* Portrait collage (≈9:16): contain so faces aren't cropped in the half-width panel. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/hero-poster.jpg"
          alt=""
          className="h-full w-full object-contain object-center"
        />
        <div className="auth-hero-overlay absolute inset-0" />
        <div className="auth-aurora-blob auth-aurora-blob-a -left-20 top-1/4" />
        <div className="auth-aurora-blob auth-aurora-blob-b right-0 bottom-1/4" />
      </div>

      <motion.div
        className="relative z-10"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
      >
        <Logo href="/" priority nameClassName="!text-white" />
      </motion.div>

      <motion.div
        className="relative z-10 max-w-lg"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.08 }}
      >
        <p className="text-xs font-medium uppercase tracking-[0.28em] text-[var(--auth-accent)]">
          Premium video-first
        </p>
        <h2 className="font-display mt-5 text-4xl leading-[1.08] text-white xl:text-[2.75rem]">
          Where presence replaces{" "}
          <span className="text-gradient-auth">swiping</span>
        </h2>
        <p className="mt-5 max-w-md text-base leading-relaxed text-white/75">
          A trust-first community for people who want real chemistry — not another
          endless scroll.
        </p>
        <ul className="mt-10 space-y-3.5">
          {highlights.map(({ icon: Icon, text }, i) => (
            <motion.li
              key={text}
              className="flex items-center gap-3 text-sm text-white/90"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.07 }}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 backdrop-blur-md">
                <Icon size={16} className="text-[var(--auth-accent)]" />
              </span>
              {text}
            </motion.li>
          ))}
        </ul>
      </motion.div>

      <p className="relative z-10 text-xs text-white/45">
        Verified community · No pay-to-be-seen · Tampa, FL
      </p>
    </div>
  );
}
