"use client";

import * as React from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Adapted from the 21st.dev "features-with-panel" block for the Templar Wallet page (W/001):
// items and heading come from the page (IT/EN), each item may carry a poster, a line of text and links,
// the rows are buttons (keyboard + screen readers), the panel is 16:10 like the recorded tour clips and takes
// 7/12 of the width so the wallet in the clip stays readable,
// and only one <video> exists at a time (the visible layout's), so a phone never downloads the desktop clip.

export interface FeatureItem {
  title: string;
  /** one sentence under the active title; also the media's alt text */
  alt?: string;
  /** a video (.mp4/.webm/.ogg), an image URL, or any text */
  content: string;
  /** still frame shown before the video plays (and instead of it with reduced motion) */
  poster?: string;
  /** shown under the text of the active item, e.g. «Nel tour →» to the chapter */
  links?: { href: string; label: string }[];
}

const DESKTOP = "(min-width: 1024px)";

function useIsDesktop() {
  const [is, setIs] = React.useState<boolean | null>(null);
  React.useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    const on = () => setIs(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return is;
}

function FeatureMedia({
  content,
  alt,
  poster,
  live = true,
}: {
  content: string | React.ReactNode;
  alt?: string;
  poster?: string;
  /** false = the poster only (server render, or the layout that is not on screen) */
  live?: boolean;
}) {
  const reduce = useReducedMotion();

  if (typeof content !== "string") {
    return <div className="w-full h-full">{content}</div>;
  }

  const isVideo = /\.(mp4|webm|ogg)$/i.test(content);
  const isImage =
    /\.(jpg|jpeg|png|webp|gif|avif|svg)$/i.test(content) ||
    /unsplash|images\./i.test(content);

  if (isVideo) {
    if (!live && poster) {
      return (
        <img src={poster} alt={alt ?? ""} className="w-full h-full object-cover" />
      );
    }
    return (
      <video
        key={content}
        src={content}
        poster={poster}
        aria-label={alt}
        autoPlay={!reduce}
        controls={!!reduce}
        muted
        loop
        playsInline
        preload={reduce ? "none" : "auto"}
        className="w-full h-full object-cover"
      />
    );
  }

  if (isImage) {
    return (
      <img src={content} alt={alt} className="w-full h-full object-cover" />
    );
  }

  return (
    <div className="flex items-center justify-center w-full h-full p-8">
      <p className="text-sm text-muted-foreground leading-relaxed">{content}</p>
    </div>
  );
}

export default function FeaturesWithPanel({
  items,
  title,
  label = "Features",
}: {
  items: FeatureItem[];
  /** optional big heading above the list (the wallet page keeps its own section head instead) */
  title?: string;
  /** accessible name of the list */
  label?: string;
}) {
  const [active, setActive] = React.useState(0);
  const desktop = useIsDesktop();
  const uid = React.useId();

  return (
    <MotionConfig reducedMotion="user">
      <div className="fp relative w-full">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:items-start">
          <div>
            {title ? (
              <h2 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl mb-10">
                {title}
              </h2>
            ) : null}

            <ul className="flex flex-col gap-1" aria-label={label}>
              {items.map((item, index) => {
                const on = active === index;
                return (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.35,
                      delay: index * 0.07,
                      ease: "easeOut",
                    }}
                    className={cn(
                      "fp-item flex flex-col rounded-xl transition-all duration-200",
                      on ? "ring-1 ring-foreground" : "ring-1 ring-transparent",
                    )}
                  >
                    <button
                      type="button"
                      id={`${uid}-t${index}`}
                      aria-expanded={on}
                      aria-controls={`${uid}-p${index}`}
                      onClick={() => setActive(index)}
                      className="flex flex-row items-center gap-4 w-full px-4 py-3.5 text-left cursor-pointer rounded-xl"
                    >
                      <span
                        className={cn(
                          "size-7 rounded-full flex items-center justify-center font-mono text-xs font-medium shrink-0 transition-colors duration-200",
                          on
                            ? "bg-foreground text-background"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {index + 1}
                      </span>
                      <span
                        className={cn(
                          "text-base md:text-lg font-semibold leading-snug transition-colors duration-200",
                          on ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {item.title}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div
                          id={`${uid}-p${index}`}
                          role="region"
                          aria-labelledby={`${uid}-t${index}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                          className="w-full overflow-hidden"
                        >
                          <div className="px-4 pb-4 pl-15">
                            {item.alt ? (
                              <p className="text-[15px] leading-relaxed text-muted-foreground">
                                {item.alt}
                              </p>
                            ) : null}
                            {item.links?.length ? (
                              <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
                                {item.links.map((l) => (
                                  <a
                                    key={l.href}
                                    href={l.href}
                                    className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-primary"
                                  >
                                    {l.label}
                                    <span aria-hidden="true">&rarr;</span>
                                  </a>
                                ))}
                              </p>
                            ) : null}
                          </div>
                          <div className="px-4 pb-4 lg:hidden">
                            <Card className="w-full overflow-hidden p-0 gap-0 aspect-16/10 relative shadow-none bg-black">
                              <div className="absolute inset-0">
                                <FeatureMedia
                                  content={item.content}
                                  alt={item.alt}
                                  poster={item.poster}
                                  live={desktop === false}
                                />
                              </div>
                            </Card>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </ul>
          </div>

          <div className="hidden lg:block sticky top-24">
            <Card className="relative w-full aspect-16/10 overflow-hidden p-0 gap-0 shadow-none bg-black">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                  className="absolute inset-0"
                >
                  <FeatureMedia
                    content={items[active].content}
                    alt={items[active].alt}
                    poster={items[active].poster}
                    live={desktop === true}
                  />
                </motion.div>
              </AnimatePresence>
            </Card>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
