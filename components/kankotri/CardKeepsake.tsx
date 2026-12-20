"use client";

import { AnimatePresence, motion, useTransform, type PanInfo } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { keepsake } from "@/content/kankotri";
import { Tx, useT } from "@/components/invitation/WeddingExperience";
import { Eyebrow } from "@/components/kankotri/primitives";
import { useTiltOffset } from "@/components/kankotri/motion3d";

const TURN_EASE = [0.45, 0, 0.2, 1] as const;

/**
 * Cards hinge on their left edge like pages. Forward: the top page lifts and
 * turns over to the left. Back: the previous page turns back onto the stack.
 */
const cardVariants = {
  enter: ({ dir, reduce }: { dir: 1 | -1; reduce: boolean }) =>
    reduce
      ? { opacity: 0 }
      : dir === 1
        ? { opacity: 0, y: 30, z: -160, scale: 0.9 }
        : { opacity: 0, rotateY: -150 },
  exit: ({ dir, reduce }: { dir: 1 | -1; reduce: boolean }) =>
    reduce
      ? { opacity: 0 }
      : dir === 1
        ? {
            rotateY: -165,
            opacity: 0,
            // Stay solid while the page lifts; fade only once it is past edge-on.
            transition: { duration: 0.75, ease: TURN_EASE, opacity: { duration: 0.25, delay: 0.45 } },
          }
        : { z: -220, opacity: 0, transition: { duration: 0.4 } },
};

export type KeepsakePage = { page: number; src: string };

/** Ceremony pages come from a per-guest route; don't run them through the shared image optimizer cache. */
const isPrivate = (src: string) => src.startsWith("/api/");

function Lightbox({
  pages,
  srcOf,
  index,
  setIndex,
  onClose,
}: {
  pages: number[];
  srcOf: (page: number) => string;
  index: number;
  setIndex: (i: number) => void;
  onClose: () => void;
}) {
  const t = useT();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const page = pages[index];

  const go = useCallback(
    (dir: 1 | -1) => {
      setZoomed(false);
      setIndex((index + dir + pages.length) % pages.length);
    },
    [index, pages.length, setIndex],
  );

  useEffect(() => {
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={t(keepsake.pages[page])}
      className="fixed inset-0 z-[90] flex flex-col bg-night/95 text-ivory backdrop-blur"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="k-caps text-xs tracking-[0.24em] text-gold">
          {index + 1} / {pages.length} · <Tx v={keepsake.pages[page]} />
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-pressed={zoomed}
            aria-label={zoomed ? "Zoom out" : "Zoom in"}
            className="k-focus grid h-11 w-11 place-items-center rounded-full border border-gold/40 text-gold-bright"
          >
            {zoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t(keepsake.close)}
            className="k-focus grid h-11 w-11 place-items-center rounded-full bg-gold text-night"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className={`relative flex-1 ${zoomed ? "overflow-auto" : "overflow-hidden"}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3 }}
            className={zoomed ? "relative h-[160svh] w-[260vw] sm:h-[200svh] sm:w-[200vw]" : "absolute inset-0 p-3 sm:p-8"}
          >
            <div className="relative h-full w-full">
              <Image
                draggable={false}
                src={srcOf(page)}
                unoptimized={isPrivate(srcOf(page))}
                alt={`Kankotri page: ${keepsake.pages[page].en}`}
                fill
                sizes={zoomed ? "260vw" : "100vw"}
                className="cursor-zoom-in object-contain"
                onClick={() => setZoomed((z) => !z)}
              />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-center gap-4 py-4">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label={t(keepsake.prev)}
          className="k-focus grid h-12 w-12 place-items-center rounded-full border border-gold/40 text-gold-bright"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label={t(keepsake.next)}
          className="k-focus grid h-12 w-12 place-items-center rounded-full border border-gold/40 text-gold-bright"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </motion.div>
  );
}

export default function CardKeepsake({ pages: entries }: { pages: KeepsakePage[] }) {
  const pages = useMemo(() => entries.map((e) => e.page), [entries]);
  const srcOf = useCallback(
    (page: number) => entries.find((e) => e.page === page)?.src ?? "",
    [entries],
  );
  const reduce = useReduceMotion();
  const t = useT();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [dir, setDir] = useState<1 | -1>(1);
  const dragged = useRef(false);
  // The whole stack leans with the phone or mouse, so the cards read as layers.
  const lean = useTiltOffset(1, !reduce);
  const stackRotateY = useTransform(lean.x, (v) => v * 6);
  const stackRotateX = useTransform(lean.y, (v) => v * -4);

  const go = useCallback(
    (d: 1 | -1) => {
      setDir(d);
      setIndex((i) => (i + d + pages.length) % pages.length);
    },
    [pages.length],
  );

  useEffect(() => {
    const onOpen = (e: Event) => {
      const page = (e as CustomEvent<{ page: number }>).detail?.page;
      const at = pages.indexOf(page);
      if (at >= 0) {
        setIndex(at);
        setOpen(true);
      }
    };
    window.addEventListener("kankotri:open", onOpen);
    return () => window.removeEventListener("kankotri:open", onOpen);
  }, [pages]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    // Swallow the click that follows a drag
    window.setTimeout(() => {
      dragged.current = false;
    }, 60);
    if (info.offset.x < -70 || info.velocity.x < -400) go(1);
    else if (info.offset.x > 70 || info.velocity.x > 400) go(-1);
  };

  // The three cards visible in the stack, top first
  const stack = [0, 1, 2].map((k) => pages[(index + k) % pages.length]).slice(0, Math.min(3, pages.length));

  return (
    <section id="kankotri" className="relative overflow-hidden bg-night px-5 py-20 text-ivory sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
          <div>
            <Eyebrow v={keepsake.eyebrow} className="text-gold" />
            <h2 className="k-display mt-4 text-[2.75rem] leading-tight sm:text-6xl">
              <Tx v={keepsake.title} />
            </h2>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-ivory/70">
              <Tx v={keepsake.intro} />
            </p>

            <ol className="mt-8 hidden space-y-1 lg:block">
              {pages.map((p, i) => (
                <li key={p}>
                  <button
                    type="button"
                    onClick={() => {
                      setDir(i > index ? 1 : -1);
                      setIndex(i);
                    }}
                    aria-current={i === index ? "true" : undefined}
                    className={`k-focus flex min-h-11 w-full items-center gap-4 rounded-xl px-3 text-left transition ${
                      i === index ? "bg-white/[0.07] text-gold-bright" : "text-ivory/65 hover:text-ivory"
                    }`}
                  >
                    <span className="k-caps w-6 text-xs">{String(i + 1).padStart(2, "0")}</span>
                    <Tx v={keepsake.pages[p]} />
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <div className="relative mx-auto aspect-[1800/1170] w-full max-w-2xl" style={{ perspective: 1400 }}>
              <motion.div
                className="absolute inset-0"
                style={reduce ? undefined : { rotateX: stackRotateX, rotateY: stackRotateY, transformStyle: "preserve-3d" }}
              >
              <AnimatePresence initial={false} custom={{ dir, reduce }}>
                {stack
                  .map((p, k) => (
                    <motion.div
                      key={p}
                      custom={{ dir, reduce }}
                      className="absolute inset-0"
                      style={{ zIndex: 10 - k, originX: 0, backfaceVisibility: "hidden" }}
                      variants={cardVariants}
                      initial="enter"
                      animate={{
                        opacity: 1,
                        x: k * 10,
                        y: k * -14,
                        z: reduce ? 0 : k * -40,
                        rotate: k === 0 ? 0 : k === 1 ? 3 : -3,
                        rotateY: 0,
                        scale: 1 - k * 0.04,
                      }}
                      exit="exit"
                      transition={{ type: "spring", stiffness: 220, damping: 26 }}
                      drag={k === 0 && !reduce ? "x" : false}
                      dragSnapToOrigin
                      onDragStart={() => {
                        dragged.current = true;
                      }}
                      onDragEnd={k === 0 ? onDragEnd : undefined}
                      whileDrag={{ rotate: -2, scale: 1.02, cursor: "grabbing" }}
                    >
                      <button
                        type="button"
                        tabIndex={k === 0 ? 0 : -1}
                        aria-hidden={k !== 0}
                        onClick={() => {
                          if (k === 0 && !dragged.current) setOpen(true);
                        }}
                        className="k-focus group relative block h-full w-full cursor-grab overflow-hidden rounded-md bg-[#f1d9c3] shadow-[0_30px_60px_rgba(0,0,0,0.45)] ring-1 ring-gold/30"
                        aria-label={`${t(keepsake.pages[p])}, open full size`}
                      >
                        <Image
                          src={srcOf(p)}
                          unoptimized={isPrivate(srcOf(p))}
                          alt=""
                          fill
                          draggable={false}
                          sizes="(min-width: 1024px) 640px, 92vw"
                          className="pointer-events-none select-none object-cover"
                        />
                        {k === 0 && (
                          <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-night/70 text-gold-bright opacity-90 backdrop-blur transition group-hover:scale-110">
                            <Maximize2 size={16} aria-hidden />
                          </span>
                        )}
                      </button>
                    </motion.div>
                  ))
                  .reverse()}
              </AnimatePresence>
              </motion.div>
            </div>

            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t(keepsake.prev)}
                className="k-focus grid h-12 w-12 place-items-center rounded-full border border-gold/40 text-gold-bright transition hover:bg-gold/15"
              >
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center gap-2" aria-hidden>
                {pages.map((p, i) => (
                  <span
                    key={p}
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-gold" : "w-1.5 bg-ivory/30"}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t(keepsake.next)}
                className="k-focus grid h-12 w-12 place-items-center rounded-full border border-gold/40 text-gold-bright transition hover:bg-gold/15"
              >
                <ChevronRight size={20} />
              </button>
            </div>
            <p className="mt-3 text-center text-sm text-ivory/60" aria-live="polite">
              <Tx v={keepsake.pages[pages[index]]} />
            </p>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <Lightbox pages={pages} srcOf={srcOf} index={index} setIndex={setIndex} onClose={() => setOpen(false)} />
        )}
      </AnimatePresence>
    </section>
  );
}
