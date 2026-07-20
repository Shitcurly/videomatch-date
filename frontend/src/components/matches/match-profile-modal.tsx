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
            className="relative flex h-[min(92dvh,44rem)] w-full flex-col overflow-hidden rounded-t-3xl bg-surface shadow-[var(--shadow-lift)] sm:h-[min(88vh,40rem)] sm:max-w-lg sm:rounded-3xl"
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
  const [mediaMode, setMediaMode] = useState<"photos" | "reel">("photos");
  const touchX = useRef<number | null>(null);

  const idx = total ? Math.min(active, total - 1) : 0;
  const go = (n: number) => {
    if (!total) return;
    setMediaMode("photos");
    setActive(((n % total) + total) % total);
  };
  const selectPhoto = (i: number) => {
    setMediaMode("photos");
    setActive(i);
  };

  const videoSrc = mediaUrl(profile.intro_reel?.video_url ?? null);
  const externalReel = profile.intro_reel?.external_url;
  const hasReel = Boolean(videoSrc || externalReel);
  const mainImage = images[idx];
  const showingReel = mediaMode === "reel" && hasReel;
  const hasDetails = Boolean(profile.bio || profile.reasons.length > 0);

  return (
    // Fill the modal without an outer scrollbar: gallery flexes, actions stay pinned.
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Main media — photo or intro reel share the same full-size stage. */}
      <div
        className="group/gallery relative min-h-0 flex-1 select-none bg-black/20"
        onTouchStart={(e) => {
          if (showingReel) return;
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (showingReel || touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? idx + 1 : idx - 1);
          touchX.current = null;
        }}
      >
        {showingReel ? (
          videoSrc ? (
            <video
              key={videoSrc}
              src={videoSrc}
              controls
              autoPlay
              playsInline
              className="absolute inset-0 h-full w-full bg-black object-contain"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-accent-soft/50 via-rose/20 to-canvas px-6 text-center">
              <p className="text-sm text-ink-muted">
                Opens their hosted intro in a new tab.
              </p>
              <a
                href={externalReel ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-[var(--accent-fg,#1a1614)]"
              >
                Watch intro reel
              </a>
            </div>
          )
        ) : mainImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mainImage}
            alt={`${profile.first_name}, photo ${idx + 1}`}
            className="absolute inset-0 h-full w-full object-contain"
            decoding="async"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent-soft via-rose/20 to-canvas font-display text-6xl text-accent">
            {profile.first_name.charAt(0).toUpperCase()}
          </div>
        )}

        {/* Photo chrome — hidden while the reel is on stage */}
        {!showingReel && total > 1 && (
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

        {showingReel && (
          <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
            Intro reel
          </span>
        )}

        {!showingReel && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-4 pt-12">
            <h2 className="font-display text-xl text-white drop-shadow-sm sm:text-2xl">
              {profile.first_name}
              {profile.age ? (
                <span className="font-sans text-base font-normal sm:text-lg">
                  , {profile.age}
                </span>
              ) : null}
            </h2>
            {profile.headline && (
              <p className="mt-0.5 line-clamp-1 text-sm text-white/85">
                {profile.headline}
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <X size={18} />
        </button>
      </div>

      {/* Compact chrome — always visible, no scrollbar. */}
      <div className="shrink-0 space-y-3 px-4 pb-3 pt-3">
        <div className="flex items-center gap-2">
          {total > 0 && (
            <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto scrollbar-none">
              {images.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => selectPhoto(i)}
                  aria-label={`View photo ${i + 1}`}
                  aria-current={!showingReel && i === idx}
                  className={cn(
                    "h-12 w-12 shrink-0 overflow-hidden rounded-lg ring-2 transition",
                    !showingReel && i === idx
                      ? "ring-accent"
                      : "ring-transparent hover:ring-accent-soft",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}

          {hasReel && (
            <button
              type="button"
              onClick={() => setMediaMode(showingReel ? "photos" : "reel")}
              aria-pressed={showingReel}
              className={cn(
                "inline-flex h-12 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                showingReel
                  ? "bg-accent text-[var(--accent-fg,#1a1614)]"
                  : "bg-accent-soft/70 text-ink hover:bg-accent-soft",
              )}
            >
              {showingReel ? (
                <>
                  <X size={14} aria-hidden />
                  Photos
                </>
              ) : (
                <>
                  <Play size={14} className="fill-current" aria-hidden />
                  Intro
                </>
              )}
            </button>
          )}
        </div>

        {hasDetails && (
          <div className="space-y-1.5">
            {profile.bio && (
              <p className="line-clamp-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {profile.bio}
              </p>
            )}
            {profile.reasons.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {profile.reasons.map((r) => (
                  <Badge key={r}>{r}</Badge>
                ))}
              </div>
            )}
          </div>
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
