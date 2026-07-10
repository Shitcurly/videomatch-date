"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type CarouselContextValue = {
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
};

const CarouselContext = createContext<CarouselContextValue | null>(null);

function useCarousel() {
  const ctx = useContext(CarouselContext);
  if (!ctx) throw new Error("Carousel controls must be used within Carousel");
  return ctx;
}

type CarouselProps = {
  children: ReactNode;
  className?: string;
  /** Enable infinite loop */
  loop?: boolean;
  /** Auto-advance interval in ms; 0 disables */
  autoplayMs?: number;
  /** Pause autoplay on hover / focus */
  pauseOnHover?: boolean;
  /** Align slides to start, center, or end */
  align?: "start" | "center" | "end";
  /** Gap between slides in px */
  gap?: number;
  /** aria-label for the carousel region */
  label?: string;
  /** Show prev/next arrow controls */
  showControls?: boolean;
  /** Fired when the active slide changes */
  onSlideChange?: (index: number) => void;
};

export function Carousel({
  children,
  className,
  loop = true,
  autoplayMs = 0,
  pauseOnHover = true,
  align = "start",
  gap = 24,
  label = "Carousel",
  showControls = false,
  onSlideChange,
}: CarouselProps) {
  const autoplayRef = useRef(
    Autoplay({
      delay: autoplayMs || 4000,
      stopOnInteraction: true,
      stopOnMouseEnter: pauseOnHover,
      stopOnFocusIn: pauseOnHover,
    }),
  );

  const plugins = autoplayMs > 0 ? [autoplayRef.current] : [];

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop,
      align,
      dragFree: false,
      containScroll: loop ? false : "trimSnaps",
      skipSnaps: false,
    },
    plugins,
  );

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  // Keep a handle on the Embla viewport node so we can attach a non-passive
  // wheel listener (see the wheel effect below).
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const setViewportNode = useCallback(
    (node: HTMLDivElement | null) => {
      emblaRef(node);
      viewportRef.current = node;
    },
    [emblaRef],
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const sync = () => {
      onSelect();
      onSlideChange?.(emblaApi.selectedScrollSnap());
    };
    sync();
    emblaApi.on("select", sync);
    emblaApi.on("reInit", sync);
    return () => {
      emblaApi.off("select", sync);
      emblaApi.off("reInit", sync);
    };
  }, [emblaApi, onSelect, onSlideChange]);

  // Translate wheel gestures into carousel scrolling. Attached natively as a
  // non-passive listener because React binds `onWheel` as passive, which makes
  // event.preventDefault() a no-op (and logs a console warning).
  useEffect(() => {
    const node = viewportRef.current;
    if (!node || !emblaApi) return;

    const onWheel = (event: globalThis.WheelEvent) => {
      const dominant =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (Math.abs(dominant) < 8) return;
      event.preventDefault();
      if (dominant > 0) emblaApi.scrollNext();
      else emblaApi.scrollPrev();
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [emblaApi]);

  return (
    <CarouselContext.Provider
      value={{ scrollPrev, scrollNext, canScrollPrev, canScrollNext }}
    >
      <div
        className={cn("group/carousel relative", className)}
        aria-roledescription="carousel"
        aria-label={label}
      >
        <div
          className="carousel-fade-edges overflow-hidden overscroll-x-contain"
          ref={setViewportNode}
        >
          <div
            className="flex items-stretch touch-pan-x"
            style={{ marginLeft: `-${gap / 2}px`, marginRight: `-${gap / 2}px` }}
          >
            {children}
          </div>
        </div>
        {showControls && <CarouselControls />}
      </div>
    </CarouselContext.Provider>
  );
}

export function CarouselSlide({
  children,
  className,
  gap = 24,
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 shrink-0 grow-0 flex-col self-stretch",
        className,
      )}
      style={{ paddingLeft: gap / 2, paddingRight: gap / 2 }}
      role="group"
      aria-roledescription="slide"
    >
      {children}
    </div>
  );
}

export function CarouselControls({
  className,
  showOnHover = true,
}: {
  className?: string;
  showOnHover?: boolean;
}) {
  const { scrollPrev, scrollNext, canScrollPrev, canScrollNext } = useCarousel();

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-y-0 left-0 right-0 z-10 flex items-center justify-between px-1 sm:px-2",
        showOnHover &&
          "opacity-0 transition-opacity duration-300 group-hover/carousel:opacity-100 group-focus-within/carousel:opacity-100 max-md:opacity-100",
        className,
      )}
    >
      <CarouselArrow
        direction="prev"
        onClick={scrollPrev}
        disabled={!canScrollPrev}
        label="Previous slide"
      />
      <CarouselArrow
        direction="next"
        onClick={scrollNext}
        disabled={!canScrollNext}
        label="Next slide"
      />
    </div>
  );
}

function CarouselArrow({
  direction,
  onClick,
  disabled,
  label,
}: {
  direction: "prev" | "next";
  onClick: () => void;
  disabled: boolean;
  label: string;
}) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full",
        "border border-accent-soft/70 bg-surface/90 text-ink shadow-[var(--shadow-soft)] backdrop-blur-md",
        "transition-all duration-300 ease-[var(--ease-premium)]",
        "hover:border-accent hover:bg-surface hover:shadow-[var(--shadow-lift)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        "disabled:pointer-events-none disabled:opacity-30",
        "active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100",
      )}
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}
