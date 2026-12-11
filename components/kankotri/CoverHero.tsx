"use client";

import { motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";

import { couple, ui } from "@/content/kankotri";
import {
  Tx,
  useWeddingExperience,
} from "@/components/invitation/WeddingExperience";
import { CardIcon } from "@/components/kankotri/primitives";

/** Where the blank medallion sits in cover-blank.jpg (fractions of the image). */
const MEDALLION = { x: 0.4988, y: 0.737, w: 0.13, h: 0.237 };
const RATIO = 2400 / 1484;

const PETALS = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 61) % 100,
  delay: (i * 0.73) % 6,
  duration: 9 + ((i * 37) % 7),
  size: 8 + ((i * 13) % 9),
  drift: ((i % 2 ? 1 : -1) * (20 + ((i * 17) % 40))),
  hue: i % 3,
}));

function Petals() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {PETALS.map((p, i) => (
        <motion.span
          key={i}
          className="absolute -top-6 block rounded-[60%_0_60%_0]"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.8,
            background:
              p.hue === 0 ? "#e8a598" : p.hue === 1 ? "#f0cf86" : "#c2485a",
            opacity: 0.85,
          }}
          initial={{ y: -40, x: 0, rotate: 0 }}
          animate={{ y: "110vh", x: p.drift, rotate: 360 }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

export default function CoverHero() {
  const { opened } = useWeddingExperience();
  const reduce = useReduceMotion();
  const ref = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const zoom = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.35]);
  const veil = useTransform(scrollYProgress, [0, 0.85], [0, 1]);
  const copyY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -80]);

  // Gentle pointer parallax on devices with a mouse
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });

  useEffect(() => {
    if (reduce || !window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth - 0.5) * -18);
      py.set((e.clientY / window.innerHeight - 0.5) * -12);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [px, py, reduce]);

  const name = (text: string, delay: number) => (
    <span className="block overflow-hidden">
      <motion.span
        className="block"
        initial={reduce ? false : { y: "110%" }}
        animate={opened ? { y: "0%" } : undefined}
        transition={{ delay, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      >
        {text}
      </motion.span>
    </span>
  );

  return (
    <section
      ref={ref}
      id="top"
      className="relative h-svh min-h-[560px] overflow-hidden bg-night"
      style={{ containerType: "size" }}
    >
      <motion.div
        className="absolute bottom-0 left-1/2"
        style={{
          width: `max(100cqw, calc(100cqh * ${RATIO}))`,
          aspectRatio: `${RATIO}`,
          x: "-50%",
          scale: zoom,
          transformOrigin: `${MEDALLION.x * 100}% ${MEDALLION.y * 100}%`,
          containerType: "inline-size",
        }}
      >
        <motion.div
          className="absolute inset-[-2%]"
          style={{ x: sx, y: sy }}
          initial={reduce ? false : { scale: 1.12, opacity: 0.4 }}
          animate={opened ? { scale: 1, opacity: 1 } : undefined}
          transition={{ duration: 2.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <Image
            src="/kankotri/cover-blank.jpg"
            alt="A palace courtyard with cusped arches, peacocks and two caparisoned elephants, from the wedding card"
            fill
            preload
            sizes="(max-aspect-ratio: 1/1) 165vh, 100vw"
            className="object-cover"
          />
        </motion.div>

        {/* Names inside the medallion */}
        <div
          className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center text-center"
          style={{
            left: `${MEDALLION.x * 100}%`,
            top: `${MEDALLION.y * 100}%`,
            width: `${MEDALLION.w * 100}%`,
            height: `${MEDALLION.h * 100}%`,
          }}
        >
          <h1 className="k-caps k-gold-text font-semibold leading-[1.02]" style={{ fontSize: "2.05cqw", letterSpacing: "0.06em" }}>
            {name(couple.bride.en, 0.9)}
            <motion.span
              className="k-display my-[0.15em] block normal-case italic text-gold-bright"
              style={{ fontSize: "0.62em", letterSpacing: "0.02em" }}
              initial={reduce ? false : { opacity: 0 }}
              animate={opened ? { opacity: 1 } : undefined}
              transition={{ delay: 1.35, duration: 0.8 }}
            >
              weds
            </motion.span>
            {name(couple.groom.en, 1.15)}
          </h1>
          <motion.span
            aria-hidden
            className="mt-[0.5cqw] block h-px bg-gold/70"
            initial={reduce ? false : { width: 0 }}
            animate={opened ? { width: "40%" } : undefined}
            transition={{ delay: 1.6, duration: 0.9 }}
          />
        </div>
      </motion.div>

      {/* Legibility veils */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[34%] bg-gradient-to-b from-night/85 via-night/40 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-night/90 to-transparent" />
      <motion.div className="pointer-events-none absolute inset-0 bg-night" style={{ opacity: veil }} />

      {opened && !reduce && <Petals />}

      {/* Headline copy */}
      <motion.div
        style={{ y: copyY }}
        className="absolute inset-x-0 top-[13svh] flex flex-col items-center px-6 text-center text-ivory sm:top-[11svh]"
      >
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={opened ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: 0.5, duration: 1 }}
        >
          <CardIcon
            name="shubh-vivah"
            label="Shubh Vivah"
            className="h-[52px] w-[104px] text-gold-bright sm:h-16 sm:w-32"
          />
        </motion.div>
        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          animate={opened ? { opacity: 1 } : undefined}
          transition={{ delay: 0.8, duration: 1 }}
          className="k-caps mt-3 rounded-full border border-gold/30 bg-night/70 px-4 py-2 text-[11px] tracking-[0.26em] text-ivory backdrop-blur-sm sm:text-xs"
        >
          <Tx v={ui.datesLine} />
        </motion.p>
      </motion.div>

      <motion.a
        href="#invitation"
        initial={reduce ? false : { opacity: 0 }}
        animate={opened ? { opacity: 1 } : undefined}
        transition={{ delay: 2.2, duration: 0.8 }}
        className="k-focus k-caps absolute bottom-5 left-1/2 flex min-h-11 -translate-x-1/2 flex-col items-center gap-1 px-4 text-[11px] tracking-[0.3em] text-ivory/75"
      >
        <Tx v={ui.scroll} />
        <motion.span
          animate={reduce ? undefined : { y: [0, 6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        >
          <ChevronDown size={18} aria-hidden />
        </motion.span>
      </motion.a>
    </section>
  );
}
