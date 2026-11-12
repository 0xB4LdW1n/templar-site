"use client";

import * as React from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The phone of the 21st.dev "phone-mockups-1" block, written for the Templar Wallet page (W/003, Android):
// one CSS-drawn phone in the site's tones (no shadow, no glow), the current shot filling its screen, a slide and
// crossfade between shots (motion, 0.35 s; a crossfade alone with reduced motion), prev/next beside the phone
// (under it on phones), one dot per shot, the current alt as the caption. Swipe on touch, ArrowLeft/ArrowRight
// while a control is focused, a slow autoplay only while on screen and until the visitor touches it.

export interface ImageItem {
  src: string;
  alt: string;
}

/** strings only: the labels travel from the Astro page to the island as props */
export interface PhoneCarouselLabels {
  /** the whole carousel, for assistive tech */
  region: string;
  prev: string;
  next: string;
  /** one dot: "Screen {n} of {total}" */
  screen: string;
}

const EN: PhoneCarouselLabels = {
  region: "Screenshots",
  prev: "Previous screen",
  next: "Next screen",
  screen: "Screen {n} of {total}",
};

const SWIPE_PX = 48;
const SWIPE_V = 400;
const AUTOPLAY_MS = 6000;

const slide = {
  enter: (d: number) => ({ x: `${d * 28}%`, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: `${d * -28}%`, opacity: 0 }),
};

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  );
}

export function PhoneCarousel({
  images,
  className,
  labels = EN,
  autoplay = true,
}: {
  images: ImageItem[];
  className?: string;
  labels?: PhoneCarouselLabels;
  /** advance every 6 s while on screen, until hovered, focused or touched */
  autoplay?: boolean;
}) {
  const n = images.length;
  const [[index, dir], setState] = React.useState<[number, 1 | -1]>([0, 1]);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [inView, setInView] = React.useState(false);
  const [held, setHeld] = React.useState(false); // hovered or focused
  const [touched, setTouched] = React.useState(false); // the visitor took over
  const reduced = useReducedMotion();

  const step = React.useCallback(
    (d: 1 | -1) => setState(([i]) => [(i + d + n) % n, d]),
    [n],
  );
  const manual = (d: 1 | -1) => {
    setTouched(true);
    step(d);
  };
  const goTo = (to: number) => {
    setTouched(true);
    setState(([i]) => [to, to > i ? 1 : -1]);
  };

  // on screen? (autoplay and the preload of the other shots wait for it)
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // the other shots warm up once the phone is on screen, so a change never shows an empty screen
  const warmed = React.useRef(false);
  React.useEffect(() => {
    if (!inView || warmed.current) return;
    warmed.current = true;
    images.forEach((im, i) => {
      if (i === index) return;
      const img = new Image();
      img.src = im.src;
    });
  }, [inView, images, index]);

  React.useEffect(() => {
    if (!autoplay || reduced || !inView || held || touched || n < 2) return;
    const t = window.setInterval(() => step(1), AUTOPLAY_MS);
    return () => window.clearInterval(t);
  }, [autoplay, reduced, inView, held, touched, n, step]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      manual(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      manual(-1);
    }
  };

  const current = images[index];
  // phones (under 640px): 44px controls, the phone about 78% of the screen (at most 300px), the caption at 12px
  const controlCls =
    "shrink-0 rounded-[var(--r)] text-foreground focus-visible:ring-0 focus-visible:ring-offset-0 max-sm:h-11 max-sm:w-11";
  const controlStyle = { borderColor: "var(--line-strong)" } as const;

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={labels.region}
        className={cn(
          // phones: the shot on top, prev · dots · next under it; from 640px: prev · phone · next in one row
          "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center justify-items-center gap-x-3 gap-y-3",
          "sm:grid-cols-[auto_minmax(0,260px)_auto] sm:justify-center sm:gap-x-4",
          className,
        )}
        onKeyDown={onKeyDown}
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        {/* the phone */}
        <div className="col-span-3 row-start-1 w-full max-w-[min(66vw,250px)] px-[3px] sm:col-span-1 sm:col-start-2 sm:max-w-[260px]">
          <div
            className="relative rounded-[40px] border p-2"
            style={{
              background: "var(--onyx)",
              borderColor: "var(--line-strong)",
            }}
          >
            {/* the side button */}
            <span
              aria-hidden="true"
              className="absolute -right-[3px] top-[19%] h-[11%] w-[3px] rounded-r-[2px]"
              style={{ background: "var(--line-strong)" }}
            />
            {/* the screen: the real shot's ratio (479×988), nothing of it cropped */}
            <div
              className="relative aspect-[479/988] w-full overflow-hidden rounded-[32px]"
              style={{ background: "var(--onyx-1)" }}
            >
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-2.5 z-10 h-[7px] w-[56px] -translate-x-1/2 rounded-full"
                style={{ background: "var(--onyx)" }}
              />
              <motion.div
                className="absolute inset-0 touch-pan-y"
                drag={n > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.12}
                dragMomentum={false}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -SWIPE_PX || info.velocity.x < -SWIPE_V) manual(1);
                  else if (info.offset.x > SWIPE_PX || info.velocity.x > SWIPE_V) manual(-1);
                }}
              >
                <AnimatePresence initial={false} custom={dir}>
                  <motion.img
                    key={index}
                    src={current.src}
                    alt={current.alt}
                    width={479}
                    height={988}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    custom={dir}
                    variants={slide}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
                    className="absolute inset-0 h-full w-full select-none object-cover"
                  />
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </div>

        {/* prev · dots · next */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={cn(controlCls, "col-start-1 row-start-2 sm:row-start-1")}
          style={controlStyle}
          aria-label={labels.prev}
          onClick={() => manual(-1)}
        >
          <Chevron dir="left" />
        </Button>
        <div className="col-start-2 row-start-2 flex items-center justify-center gap-1">
          {images.map((im, i) => (
            <button
              key={im.src}
              type="button"
              className="grid h-6 w-6 place-items-center max-sm:h-11 max-sm:w-11"
              aria-label={labels.screen.replace("{n}", String(i + 1)).replace("{total}", String(n))}
              aria-current={i === index ? "true" : undefined}
              onClick={() => goTo(i)}
            >
              {/* the current one in the strong ink, the others muted and half transparent: apart in both themes */}
              <span
                aria-hidden="true"
                className={cn("block h-1.5 w-1.5 rounded-full transition-opacity", i !== index && "opacity-50")}
                style={{ background: i === index ? "var(--ink-strong)" : "var(--muted)" }}
              />
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={cn(controlCls, "col-start-3 row-start-2 sm:row-start-1")}
          style={controlStyle}
          aria-label={labels.next}
          onClick={() => manual(1)}
        >
          <Chevron dir="right" />
        </Button>

        {/* the caption: the current alt, like the old figcaption */}
        <p
          aria-live="polite"
          className="col-span-3 row-start-3 m-0 max-w-[min(66vw,250px)] text-balance text-center font-mono text-[12px] font-semibold uppercase leading-[1.5] tracking-[.1em] text-muted-foreground sm:col-span-1 sm:col-start-2 sm:max-w-[260px] sm:text-[11px]"
        >
          {current.alt}
        </p>
      </div>
    </MotionConfig>
  );
}
