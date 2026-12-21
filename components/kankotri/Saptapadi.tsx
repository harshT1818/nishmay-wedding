"use client";

import { AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import { ChevronsDown } from "lucide-react";
import { useRef, useState } from "react";

import { saptapadi, toGujaratiDigits, ui } from "@/content/kankotri";
import { Tx, useWeddingExperience } from "@/components/invitation/WeddingExperience";
import { CardIcon, Eyebrow } from "@/components/kankotri/primitives";
import { SceneBoundary, useCan3D } from "@/components/kankotri/three/support";

// three.js is only downloaded when a capable device nears this section.
const HavanScene = dynamic(() => import("@/components/kankotri/three/HavanScene"), { ssr: false });

const STEPS = 7;
// Footprints walk clockwise around the fire, starting bottom-left.
const ANGLES = Array.from({ length: STEPS }, (_, i) => 150 + (i * 240) / (STEPS - 1));
const RING_SIZE = "aspect-square w-[min(80vw,40svh,420px)]";

/** With the 3D scene showing, a compact row of steps to jump between vows. */
function StepDots({ active, onPick }: { active: number; onPick: (i: number) => void }) {
  const { lang } = useWeddingExperience();
  return (
    <div className="flex items-center justify-center gap-0.5">
      {Array.from({ length: STEPS }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onPick(i)}
          aria-label={`${saptapadi.step.en} ${i + 1}: ${saptapadi.vows[i].en}`}
          aria-current={i === active ? "step" : undefined}
          className="k-focus group grid h-11 w-9 place-items-center rounded-full"
        >
          <span
            className={`k-caps grid h-7 w-7 place-items-center rounded-full border text-[11px] transition-colors ${
              i === active
                ? "border-gold-bright bg-gold-bright text-night"
                : i < active
                  ? "border-gold/70 text-gold-bright"
                  : "border-white/20 text-ivory/50 group-hover:border-gold/50"
            }`}
          >
            {lang === "gu" ? toGujaratiDigits(String(i + 1)) : i + 1}
          </span>
        </button>
      ))}
    </div>
  );
}

function Ring({
  active,
  onPick,
}: {
  active: number;
  onPick: (i: number) => void;
}) {
  const { lang } = useWeddingExperience();
  return (
    <div className={`relative ${RING_SIZE}`}>
      {/* faint orbit */}
      <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <circle cx="50" cy="50" r="40" fill="none" stroke="#d4aa5a" strokeOpacity="0.18" strokeDasharray="1 2.2" />
        <motion.circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="#f0cf86"
          strokeWidth="0.6"
          strokeLinecap="round"
          transform="rotate(150 50 50)"
          pathLength={1}
          initial={false}
          animate={{ pathLength: active < 0 ? 0 : (active / (STEPS - 1)) * (240 / 360) }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>

      {/* Havan kund with a living flame */}
      <div className="absolute left-1/2 top-1/2 grid h-[38%] w-[38%] -translate-x-1/2 -translate-y-1/2 place-items-center">
        <motion.span
          aria-hidden
          className="absolute inset-[-25%] rounded-full bg-[radial-gradient(circle,rgba(240,160,70,0.5)_0%,rgba(200,80,40,0.18)_45%,transparent_70%)]"
          animate={{ opacity: 0.55 + Math.max(active, 0) * 0.07, scale: 0.9 + Math.max(active, 0) * 0.04 }}
          transition={{ duration: 0.8 }}
        />
        <CardIcon name="havan-kund" label="Havan kund" className="k-flicker relative h-full w-full text-gold-bright" />
      </div>

      {ANGLES.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const x = 50 + 40 * Math.cos(rad);
        const y = 50 + 40 * Math.sin(rad);
        const lit = i <= active;
        const current = i === active;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onPick(i)}
            aria-label={`${saptapadi.step.en} ${i + 1}: ${saptapadi.vows[i].en}`}
            aria-current={current ? "step" : undefined}
            className="k-focus absolute grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <motion.span
              className="absolute inset-1 rounded-full border"
              animate={{
                borderColor: current ? "rgba(240,207,134,0.9)" : "rgba(240,207,134,0)",
                scale: current ? 1 : 0.7,
              }}
            />
            <motion.span
              animate={{
                opacity: lit ? 1 : 0.25,
                scale: current ? 1.15 : lit ? 1 : 0.85,
              }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="grid place-items-center"
              style={{ rotate: deg + 180 }}
            >
              <CardIcon name="footprint" className={`h-8 w-6 ${lit ? "text-gold-bright" : "text-ivory"}`} />
            </motion.span>
            <span
              aria-hidden
              className={`k-caps absolute -bottom-3 text-[11px] ${lit ? "text-gold" : "text-ivory/30"}`}
            >
              {lang === "gu" ? toGujaratiDigits(String(i + 1)) : i + 1}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function VowText({ active }: { active: number }) {
  const { lang } = useWeddingExperience();
  const reduce = useReduceMotion();
  return (
    <div className="relative h-[7.5rem] w-full max-w-xl text-center sm:h-32" aria-live="polite">
      <AnimatePresence mode="wait">
        {active < 0 ? (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-sm text-ivory/60"
          >
            <Tx v={saptapadi.hint} />
          </motion.p>
        ) : (
          <motion.div
            key={active}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14, filter: "blur(6px)" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="k-caps text-[11px] tracking-[0.3em] text-gold">
              <Tx v={saptapadi.step} />{" "}
              {lang === "gu" ? toGujaratiDigits(String(active + 1)) : active + 1} / {lang === "gu" ? "૭" : 7}
            </p>
            <p className="k-display mt-2 text-[2rem] italic leading-tight text-ivory sm:text-5xl">
              <Tx v={saptapadi.vows[active]} />
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Saptapadi() {
  const reduce = useReduceMotion();
  const ref = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(-1);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const glow = useTransform(scrollYProgress, [0, 1], [0.15, 0.55]);

  // 3D havan: fetched once the section is a screen away, drawn only while on screen.
  const can3D = useCan3D();
  const near = useInView(ref, { once: true, margin: "100% 0px 100% 0px" });
  const onScreen = useInView(ref, { margin: "10% 0px 10% 0px" });
  const [sceneFailed, setSceneFailed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const use3D = can3D && !sceneFailed;
  const show3D = use3D && sceneReady;

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    // A short lead-in before the first step, then seven equal bands.
    const step = Math.floor(((p - 0.06) / 0.88) * STEPS);
    setActive(Math.max(-1, Math.min(STEPS - 1, step)));
  });

  const pick = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const travel = el.offsetHeight - window.innerHeight;
    const p = 0.06 + ((i + 0.5) / STEPS) * 0.88;
    window.scrollTo({ top: top + travel * p, behavior: reduce ? "auto" : "smooth" });
  };

  if (reduce) {
    return (
      <section ref={ref} id="saptapadi" className="bg-night px-6 py-20 text-ivory">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow v={saptapadi.eyebrow} className="justify-center text-gold" />
          <h2 className="k-display mt-4 text-5xl"><Tx v={saptapadi.title} /></h2>
          <ol className="mt-10 space-y-4 text-left">
            {saptapadi.vows.map((v, i) => (
              <li key={i} className="flex items-center gap-4 border-b border-white/10 pb-4">
                <CardIcon name="footprint" className="h-8 w-6 text-gold" />
                <span className="k-display text-2xl italic"><Tx v={v} /></span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} id="saptapadi" className="relative h-[340svh] bg-night text-ivory">
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center overflow-hidden px-6 pb-6 pt-14">
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background:radial-gradient(45%_40%_at_50%_52%,#8c1c2e_0%,transparent_75%)]"
          style={{ opacity: glow }}
        />
        {use3D && near && (
          <motion.div
            className="pointer-events-none absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: sceneReady ? 1 : 0 }}
            transition={{ duration: 1 }}
          >
            <SceneBoundary onError={() => setSceneFailed(true)}>
              <HavanScene
                progress={scrollYProgress}
                active={active}
                running={onScreen}
                onReady={() => setSceneReady(true)}
              />
            </SceneBoundary>
            {/* Keep the title and vows legible over the scene */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[26%] bg-gradient-to-b from-night via-night/70 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[24%] bg-gradient-to-t from-night via-night/70 to-transparent" />
          </motion.div>
        )}
        <div className="relative flex flex-col items-center text-center">
          <Eyebrow v={saptapadi.eyebrow} className="text-gold" />
          <h2 className="k-display mt-2 text-4xl sm:text-6xl">
            <Tx v={saptapadi.title} />
          </h2>
          <p className="mt-2 hidden max-w-md text-sm text-ivory/65 sm:block">
            <Tx v={saptapadi.intro} />
          </p>
        </div>
        <div className="relative mt-4">
          {show3D ? (
            <div className={`flex flex-col justify-end ${RING_SIZE}`}>
              <StepDots active={active} onPick={pick} />
            </div>
          ) : (
            <Ring active={active} onPick={pick} />
          )}
        </div>
        <div className="relative mt-2 flex w-full justify-center">
          <VowText active={active} />
        </div>
        <motion.p
          className="k-script relative text-3xl leading-tight text-gold-bright sm:text-4xl"
          animate={{ opacity: active === STEPS - 1 ? 1 : 0, y: active === STEPS - 1 ? 0 : 10 }}
          transition={{ duration: 0.8 }}
        >
          <Tx v={saptapadi.signature} />
        </motion.p>

        {/* The pinned walk is long on a phone: let guests step past it */}
        <a
          href="#family"
          aria-hidden={active === STEPS - 1 || undefined}
          tabIndex={active === STEPS - 1 ? -1 : undefined}
          className={`k-focus k-caps absolute bottom-4 right-4 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 bg-night/70 px-4 text-[11px] tracking-[0.2em] text-ivory/75 backdrop-blur transition duration-500 hover:border-gold/50 hover:text-ivory ${
            active === STEPS - 1 ? "pointer-events-none opacity-0" : ""
          }`}
        >
          <Tx v={ui.skip} />
          <ChevronsDown size={14} aria-hidden />
        </a>
      </div>
    </section>
  );
}
