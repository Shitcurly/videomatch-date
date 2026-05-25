"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuthSession } from "@/hooks/use-auth-session";

export function Hero() {
  const { ready, authed } = useAuthSession();
  return (
    <section className="relative min-h-[92vh] overflow-hidden pt-28">
      {/* Video background — add hero-loop.mp4 per docs/MEDIA_PROMPTS.md */}
      <div className="absolute inset-0 hero-gradient">
        <video
          className="h-full w-full object-cover opacity-90"
          autoPlay
          muted
          loop
          playsInline
          poster="/media/hero-poster.jpg"
          onError={(e) => {
            (e.target as HTMLVideoElement).style.display = "none";
          }}
        >
          <source src="/media/hero-loop.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-canvas/30 via-canvas/50 to-canvas" />
      </div>

      <div className="relative mx-auto flex max-w-6xl flex-col items-center px-6 pb-24 pt-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <Badge className="mb-6">Premium video-first connection</Badge>
          <h1 className="font-display max-w-4xl text-4xl leading-tight tracking-tight text-ink sm:text-5xl md:text-6xl lg:text-7xl">
            Where presence replaces{" "}
            <span className="text-gradient-gold">swiping</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-ink-muted md:text-xl">
            Curated video introductions, themed live salons, and emotionally
            intelligent matching — designed for people who want real chemistry,
            not a marketplace.
          </p>
        </motion.div>

        <motion.div
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          {ready && authed ? (
            <Link href="/dashboard">
              <Button size="lg">Open your atelier</Button>
            </Link>
          ) : (
            <Link href="/register">
              <Button size="lg">Begin your introduction</Button>
            </Link>
          )}
          <Link href="#how-it-works">
            <Button variant="secondary" size="lg" className="gap-2">
              <Play size={16} className="fill-ink" />
              See how it works
            </Button>
          </Link>
        </motion.div>

        <motion.p
          className="mt-12 text-sm text-ink-muted"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          No infinite swipe decks · Verified community · Live moments
        </motion.p>
      </div>
    </section>
  );
}
