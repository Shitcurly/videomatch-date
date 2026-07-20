"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronDown, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";

export function Hero() {
  const { ready, authed } = useAuthSession();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);

  // React does not reliably reflect the `muted` attribute to the DOM property,
  // so browsers treat the video as unmuted and block autoplay. Force muted on
  // the element and start playback explicitly once mounted.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    const attempt = video.play();
    if (attempt) {
      attempt.catch(() => {
        // Autoplay may still be refused (e.g. data-saver); gradient remains.
      });
    }
    // First frame may already be buffered (bfcache / warm connection).
    if (video.readyState >= 2) setVideoReady(true);
  }, []);

  return (
    <section className="relative flex min-h-dvh flex-col overflow-hidden">
      {/* Full-bleed media. No poster: a mismatched still would flash before the
          clip loads and would split bandwidth with it. The gradient covers the
          brief moment before the first video frame decodes, then we fade in. */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 hero-gradient" />
        <video
          ref={videoRef}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out",
            videoReady ? "opacity-100" : "opacity-0",
          )}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onLoadedData={() => setVideoReady(true)}
          onError={(e) => {
            (e.target as HTMLVideoElement).style.display = "none";
          }}
        >
          <source src="/media/hero-loop.mp4" type="video/mp4" />
        </video>
        {/* Soft vignette — keeps photography visible, no flat gray slab */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--canvas) 55%, transparent) 0%, color-mix(in srgb, var(--canvas) 25%, transparent) 38%, color-mix(in srgb, var(--canvas) 45%, transparent) 72%, var(--canvas) 100%)",
          }}
        />
      </div>

      {/* Content — fills viewport under the fixed header */}
      <div className="relative z-10 flex flex-1 flex-col px-5 pb-8 pt-24 sm:px-6 sm:pb-10 sm:pt-28">
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            <p className="mb-4 inline-flex items-center rounded-full border border-accent-soft/50 bg-surface/40 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-ink backdrop-blur-md sm:mb-5 sm:text-xs">
              Premium video-first connection
            </p>

            <h1 className="font-display text-[2.35rem] leading-[1.08] tracking-tight text-ink sm:text-5xl md:text-6xl lg:text-[4.25rem]">
              Where presence replaces{" "}
              <span className="text-gradient-gold">swiping</span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-muted sm:mt-5 sm:text-lg md:max-w-2xl md:text-xl">
              Curated video introductions, themed live events, and emotionally
              intelligent matching — designed for people who want real chemistry,
              not a marketplace.
            </p>
          </motion.div>

          <motion.div
            className="mt-7 flex w-full max-w-md flex-col items-stretch gap-3 sm:mt-9 sm:max-w-none sm:flex-row sm:items-center sm:justify-center sm:gap-4"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            {ready && authed ? (
              <Link href="/dashboard" className="sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">
                  Open your atelier
                </Button>
              </Link>
            ) : (
              <Link href="/register" className="sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">
                  Begin your introduction
                </Button>
              </Link>
            )}
            <Link href="#how-it-works" className="sm:w-auto">
              <Button
                variant="secondary"
                size="lg"
                className="w-full gap-2 bg-surface/35 backdrop-blur-md sm:w-auto"
              >
                <Play size={16} className="fill-ink" />
                See how it works
              </Button>
            </Link>
          </motion.div>

          <motion.p
            className="mt-6 text-[11px] tracking-wide text-ink-muted sm:mt-8 sm:text-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.5 }}
          >
            No infinite swipe decks · Verified community · Live moments
          </motion.p>
        </div>

        <motion.a
          href="#philosophy"
          className="mx-auto mt-6 flex flex-col items-center gap-1 text-ink-muted transition-colors hover:text-ink sm:mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.5 }}
          aria-label="Scroll to philosophy"
        >
          <span className="text-[10px] uppercase tracking-[0.18em]">Explore</span>
          <ChevronDown size={18} className="animate-bounce" aria-hidden />
        </motion.a>
      </div>
    </section>
  );
}
