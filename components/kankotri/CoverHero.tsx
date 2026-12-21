"use client";

import { motion, useInView, useScroll, useTransform, type MotionValue } from "framer-motion";
import dynamic from "next/dynamic";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import { couple, ui, type L } from "@/content/kankotri";
import {
  Tx,
  useWeddingExperience,
} from "@/components/invitation/WeddingExperience";
import { CardIcon } from "@/components/kankotri/primitives";
import { useTiltOffset } from "@/components/kankotri/motion3d";
import { SceneBoundary, useCan3D } from "@/components/kankotri/three/support";

const loadPetalScene = () => import("@/components/kankotri/three/PetalScene");
// The same WebGL petals as the finale, in a lighter "cover" mix.
const PetalScene = dynamic(loadPetalScene, { ssr: false });

/** Where the blank medallion sits in cover-blank.jpg (fractions of the image). */
const MEDALLION = { x: 0.4935, y: 0.7406, w: 0.13, h: 0.237 };
const RATIO = 2400 / 1484;

/** Used only where WebGL is off: phones on Data Saver, very low memory, or a failed scene. */
const PETALS = Array.from({ length: 18 }, (_, i) => ({
  band: i % 3, // 0 far, 1 middle, 2 near
  left: (i * 61) % 100,
  delay: (i * 0.73) % 6,
  duration: 9 + ((i * 37) % 7),
  size: 8 + ((i * 13) % 9),
  drift: ((i % 2 ? 1 : -1) * (20 + ((i * 17) % 40))),
  tone: (i * 7) % 3,
  flipX: 1.6 + ((i * 29) % 15) / 10,
  flipY: 2.2 + ((i * 41) % 17) / 10,
}));

// Deeper at the base (bottom left corner of the leaf shape), lighter at the edge.
const FALLBACK_TONES = [
  "radial-gradient(120% 120% at 100% 0%, #fcc341 0%, #f59e0b 55%, #c2620a 100%)",
  "radial-gradient(120% 120% at 100% 0%, #fbbf24 0%, #f97316 55%, #b4500c 100%)",
  "radial-gradient(120% 120% at 100% 0%, #e58a96 0%, #c2185b 55%, #7a1028 100%)",
];

/** How each depth band looks and how far it shifts with tilt. */
const BANDS = [
  { scale: 0.65, opacity: 0.55, speed: 1.35, shift: 1.1 },
  { scale: 1, opacity: 0.8, speed: 1, shift: 1.6 },
  { scale: 1.45, opacity: 0.95, speed: 0.8, shift: 2.4 },
] as const;

function PetalBand({ band, tx, ty }: { band: 0 | 1 | 2; tx: MotionValue<number>; ty: MotionValue<number> }) {
  const b = BANDS[band];
  const x = useTransform(tx, (v) => v * b.shift);
  const y = useTransform(ty, (v) => v * b.shift);
  return (
    <motion.div className="absolute inset-0" style={{ x, y }}>
      {PETALS.filter((p) => p.band === band).map((p, i) => (
        <motion.span
          key={i}
          className="absolute -top-6 block rounded-[60%_0_60%_0]"
          style={{
            left: `${p.left}%`,
            width: p.size * b.scale,
            height: p.size * b.scale * 0.8,
            background: FALLBACK_TONES[p.tone],
            opacity: b.opacity,
            transformPerspective: 120,
          }}
          initial={{ y: -40, x: 0, rotate: 0, rotateX: 0, rotateY: 0 }}
          animate={{ y: "110vh", x: p.drift, rotate: 360, rotateX: 360, rotateY: 360 }}
          transition={{
            default: {
              duration: p.duration * b.speed,
              delay: p.delay,
              repeat: Infinity,
              ease: "linear",
            },
            // Tumbling on two axes at different rates reads as a real petal.
            rotateX: { duration: p.flipX, repeat: Infinity, ease: "linear" },
            rotateY: { duration: p.flipY, repeat: Infinity, ease: "linear" },
          }}
        />
      ))}
    </motion.div>
  );
}

function Petals({ tx, ty }: { tx: MotionValue<number>; ty: MotionValue<number> }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <PetalBand band={0} tx={tx} ty={ty} />
      <PetalBand band={1} tx={tx} ty={ty} />
      <PetalBand band={2} tx={tx} ty={ty} />
    </div>
  );
}

export default function CoverHero({ datesLine }: { datesLine: L }) {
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

  // Depth: the courtyard (far) shifts least, the names a little more,
  // the headline and the nearest petals most. Mouse on desktop, tilt on phones.
  const tilt = useTiltOffset(-9, !reduce);
  const sx = tilt.x;
  const sy = tilt.y;
  // Names sit just above the medallion: a touch more travel than the courtyard.
  const nameX = useTransform(tilt.x, (v) => v * 1.3);
  const nameY = useTransform(tilt.y, (v) => v * 1.3);
  const copyX = useTransform(tilt.x, (v) => v * 1.6);
  const copyLift = useTransform([copyY, tilt.y], ([s, t]: number[]) => s + t * 1.6);

  // Realistic WebGL petals on capable devices; the light DOM petals elsewhere.
  const can3D = useCan3D();
  const [sceneFailed, setSceneFailed] = useState(false);
  const onScreen = useInView(ref);
  const webgl = can3D && !sceneFailed;
  useEffect(() => {
    // Fetch the scene while the guest is still on the gate, after the
    // cover image has had its turn, so the petals are ready on open.
    if (!can3D || reduce) return;
    const id = window.setTimeout(() => void loadPetalScene(), 1500);
    return () => window.clearTimeout(id);
  }, [can3D, reduce]);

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
            draggable={false}
            src="/kankotri/cover-blank.jpg"
            alt="A palace courtyard with cusped arches, peacocks and two caparisoned elephants, from the wedding card"
            fill
            preload
            sizes="(max-aspect-ratio: 1/1) 165vh, 100vw"
            className="object-cover"
          />
        </motion.div>

        {/* Names inside the medallion */}
        <motion.div
          className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center text-center"
          style={{
            x: nameX,
            y: nameY,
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
          {/* Out of flow, so it doesn't push the names above the oval's centre */}
          <motion.span
            aria-hidden
            className="absolute left-1/2 top-[calc(50%+3.4cqw)] block h-px -translate-x-1/2 bg-gold/70"
            initial={reduce ? false : { width: 0 }}
            animate={opened ? { width: "40%" } : undefined}
            transition={{ delay: 1.6, duration: 0.9 }}
          />
        </motion.div>
      </motion.div>

      {/* Legibility veils */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[34%] bg-gradient-to-b from-night/85 via-night/40 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-night/90 to-transparent" />
      <motion.div className="pointer-events-none absolute inset-0 bg-night" style={{ opacity: veil }} />

      {opened && !reduce && webgl && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 1.8 }}
        >
          <SceneBoundary onError={() => setSceneFailed(true)}>
            <PetalScene running={onScreen} variant="cover" tilt />
          </SceneBoundary>
        </motion.div>
      )}
      {opened && !reduce && !webgl && <Petals tx={tilt.x} ty={tilt.y} />}

      {/* Headline copy */}
      <motion.div
        style={{ x: copyX, y: copyLift }}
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
          <Tx v={datesLine} />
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
