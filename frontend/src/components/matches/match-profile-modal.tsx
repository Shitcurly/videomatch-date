"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Play,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { mediaUrl } from "@/lib/media-url";
import type { DiscoverProfile } from "@/lib/api";
import { cn } from "@/lib/utils";

type MatchProfileModalProps = {
  profile: DiscoverProfile | null;
  conversationId?: number | null;
  /** Optional "like back" action, used from the Likes-you list. */
  onLikeBack?: () => void;
  likeBackBusy?: boolean;
  onClose: () => void;
};

export function MatchProfileModal({
  profile,
  conversationId,
  onLikeBack,
  likeBackBusy,
  onClose,
}: MatchProfileModalProps) {
  const [mounted, setMounted] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!profile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [profile, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {profile && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
          <motion.button
            type="button"
            aria-label="Close profile"
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${profile.first_name}'s profile`}
            className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface shadow-[var(--shadow-lift)] sm:max-h-[88vh] sm:max-w-lg sm:rounded-3xl"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 28 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 28 }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
          >
            <ProfileBody profile={profile} onClose={onClose} />

            {/* Sticky action bar */}
            <div className="flex shrink-0 gap-3 border-t border-accent-soft/60 bg-surface/95 p-4 backdrop-blur-md">
              {onLikeBack ? (
                <Button
                  className="flex-1 gap-2"
                  onClick={onLikeBack}
                  disabled={likeBackBusy}
                >
                  <Heart size={18} />
                  {likeBackBusy ? "…" : "Like back"}
                </Button>
              ) : (
                <Link
                  href={conversationId ? `/messages/${conversationId}` : "/messages"}
                  className="flex-1"
                >
                  <Button className="w-full gap-2">
                    <MessageCircle size={18} />
                    Message
                  </Button>
                </Link>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function ProfileBody({
  profile,
  onClose,
}: {
  profile: DiscoverProfile;
  onClose: () => void;
}) {
  const photos = (profile.photos ?? []).map((p) => mediaUrl(p.url) ?? p.url);
  const avatar = mediaUrl(profile.avatar_url);
  const images = photos.length > 0 ? photos : avatar ? [avatar] : [];
  const total = images.length;
  const [active, setActive] = useState(0);
  const [reelPlaying, setReelPlaying] = useState(false);
  const touchX = useRef<number | null>(null);

  const idx = total ? Math.min(active, total - 1) : 0;
  const go = (n: number) => total && setActive(((n % total) + total) % total);

  const videoSrc = mediaUrl(profile.intro_reel?.video_url ?? null);
  const externalReel = profile.intro_reel?.external_url;
  const hasReel = Boolean(videoSrc || externalReel);
  const mainImage = images[idx];

  return (
    <div className="scrollbar-none flex-1 overflow-y-auto">
      {/* Gallery */}
      <div
        className="group/gallery relative h-[42vh] max-h-[30rem] w-full select-none bg-accent-soft/30 sm:h-80"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - (touchX.current ?? 0);
          if (Math.abs(dx) > 40) go(dx < 0 ? idx + 1 : idx - 1);
          touchX.current = null;
        }}
      >
        {mainImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mainImage}
            alt={`${profile.first_name}, photo ${idx + 1}`}
            className="h-full w-full object-cover"
            decoding="async"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent-soft via-rose/20 to-canvas font-display text-6xl text-accent">
            {profile.first_name.charAt(0).toUpperCase()}
          </div>
        )}

        {/* Prev / next + counter */}
        {total > 1 && (
          <>
            <GalleryArrow
              dir="prev"
              onClick={() => go(idx - 1)}
              className="left-2 top-1/2 -translate-y-1/2"
            />
            <GalleryArrow
              dir="next"
              onClick={() => go(idx + 1)}
              className="right-2 top-1/2 -translate-y-1/2"
            />
            <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
              {idx + 1} / {total}
            </span>
            {/* Progress dashes */}
            <div className="absolute inset-x-0 top-2 flex justify-center gap-1 px-16">
              {images.map((src, i) => (
                <span
                  key={src + i}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors",
                    i === idx ? "bg-white" : "bg-white/40",
                  )}
                />
              ))}
            </div>
          </>
        )}

        {/* Name overlay */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-5 pt-16">
          <h2 className="font-display text-2xl text-white drop-shadow-sm">
            {profile.first_name}
            {profile.age ? (
              <span className="font-sans text-lg font-normal">, {profile.age}</span>
            ) : null}
          </h2>
          {profile.headline && (
            <p className="mt-0.5 line-clamp-2 text-sm text-white/85">
              {profile.headline}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <X size={18} />
        </button>
      </div>

      {/* Thumbnail rail — wraps so all photos are visible at a glance */}
      {total > 1 && (
        <div className="flex flex-wrap gap-2 px-5 pt-4">
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View photo ${i + 1}`}
              aria-current={i === idx}
              className={cn(
                "h-16 w-16 shrink-0 overflow-hidden rounded-xl ring-2 transition",
                i === idx ? "ring-accent" : "ring-transparent hover:ring-accent-soft",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      <div className="space-y-5 p-5">
        {/* Intro reel */}
        {hasReel && (
          <section>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
              <Video size={14} className="text-accent" aria-hidden />
              Intro reel
            </p>
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-gradient-to-br from-accent-soft/50 via-rose/20 to-canvas">
              {reelPlaying && videoSrc ? (
                <video
                  src={videoSrc}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : reelPlaying && externalReel ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-sm text-ink-muted">
                    Opens their hosted intro in a new tab.
                  </p>
                  <a
                    href={externalReel}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-accent hover:underline"
                  >
                    Watch intro reel
                  </a>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setReelPlaying(true)}
                  className="group flex h-full w-full flex-col items-center justify-center gap-2 transition-colors hover:bg-ink/[0.03]"
                  aria-label={`Play ${profile.first_name}'s intro reel`}
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface/95 shadow-[var(--shadow-soft)] ring-1 ring-accent-soft transition-transform group-hover:scale-105">
                    <Play size={24} className="ml-0.5 text-ink" fill="currentColor" />
                  </span>
                  <span className="text-sm text-ink-muted group-hover:text-ink">
                    Watch intro
                  </span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* About */}
        {profile.bio && (
          <section>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
              About
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
              {profile.bio}
            </p>
          </section>
        )}

        {/* Why you matched */}
        {profile.reasons.length > 0 && (
          <section>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
              <Sparkles size={14} className="text-accent" aria-hidden />
              In common
            </p>
            <div className="flex flex-wrap gap-2">
              {profile.reasons.map((r) => (
                <Badge key={r}>{r}</Badge>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function GalleryArrow({
  dir,
  onClick,
  className,
}: {
  dir: "prev" | "next";
  onClick: () => void;
  className?: string;
}) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "prev" ? "Previous photo" : "Next photo"}
      className={cn(
        "absolute z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition",
        "hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        "sm:opacity-0 sm:group-hover/gallery:opacity-100",
        className,
      )}
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}
