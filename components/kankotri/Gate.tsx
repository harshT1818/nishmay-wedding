"use client";

import { AnimatePresence, motion, useTransform } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import { Volume2 } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { ui } from "@/content/kankotri";
import {
  Tx,
  useWeddingExperience,
} from "@/components/invitation/WeddingExperience";
import { ARCH_PATH, CardIcon } from "@/components/kankotri/primitives";
import { LangToggle } from "@/components/kankotri/TopBar";
import { requestTiltPermission, useTiltOffset } from "@/components/kankotri/motion3d";

const EASE = [0.7, 0, 0.2, 1] as const;
// The doors swing for SWING seconds after DELAY, then the gate unmounts.
const DELAY = 0.25;
const SWING = 1.6;

function Door({ side, open }: { side: "left" | "right"; open: boolean }) {
  const reduce = useReduceMotion();
  const isLeft = side === "left";
  return (
    <motion.div
      aria-hidden
      className={`absolute inset-y-0 w-1/2 overflow-hidden bg-teal ${isLeft ? "left-0" : "right-0"}`}
      style={{
        transformOrigin: isLeft ? "left center" : "right center",
        backfaceVisibility: "hidden",
      }}
      initial={false}
      animate={
        open
          ? reduce
            ? { opacity: 0 }
            : // Stop short of edge-on: with backface hidden, passing 90° makes
              // the door blink out. Instead it fades away through the second
              // half of the swing, so nothing is left to cut when the gate goes.
              { rotateY: isLeft ? 84 : -84, opacity: [1, 1, 0] }
          : { rotateY: 0, opacity: 1 }
      }
      transition={
        reduce
          ? { duration: 0.4 }
          : {
              rotateY: { duration: SWING, ease: EASE, delay: DELAY },
              opacity: { duration: SWING, ease: "easeIn", times: [0, 0.45, 1], delay: DELAY },
            }
      }
    >
      <div className="k-jaali absolute inset-0" />
      <div
        className={`absolute inset-0 ${isLeft ? "bg-gradient-to-r" : "bg-gradient-to-l"} from-night/80 via-transparent to-night/30`}
      />
      {/* Arch panel inlay */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className={`absolute top-[9%] h-[78%] w-[68%] ${isLeft ? "right-[12%]" : "left-[12%]"}`}
      >
        <path
          d={ARCH_PATH}
          fill="rgba(10,38,37,0.55)"
          stroke="#d4aa5a"
          strokeWidth={1.2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div
        className={`absolute inset-y-0 w-[6px] bg-gradient-to-b from-gold-deep via-gold-bright to-gold-deep ${isLeft ? "right-0" : "left-0"}`}
      />
      <div className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-gold-deep to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-gold-deep to-transparent" />
      {!reduce && (
        <>
          {/* The door darkens as it turns away from the light... */}
          <motion.div
            className="absolute inset-0 bg-black"
            initial={false}
            animate={{ opacity: open ? 0.7 : 0 }}
            transition={{ duration: SWING, ease: EASE, delay: DELAY }}
          />
          {/* ...and a band of gold light slides across it as it swings. */}
          <motion.div
            className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-gold-bright/45 to-transparent mix-blend-screen"
            initial={false}
            animate={
              open
                ? { x: isLeft ? ["-100%", "220%"] : ["220%", "-100%"], opacity: [0, 1, 0] }
                : { x: "-100%", opacity: 0 }
            }
            transition={{ duration: 1.1, ease: "easeInOut", delay: 0.3 }}
          />
        </>
      )}
    </motion.div>
  );
}

const noopSubscribe = () => () => {};

export default function Gate({ guestName }: { guestName: string }) {
  const { opened, startExperience } = useWeddingExperience();
  const reduce = useReduceMotion();
  const [gone, setGone] = useState(false);
  // Before opening, the invitation card leans gently with the phone or mouse.
  const lean = useTiltOffset(1, !reduce && !opened);
  const cardRotateY = useTransform(lean.x, (v) => v * 7);
  const cardRotateX = useTransform(lean.y, (v) => v * -7);
  const open = () => {
    requestTiltPermission();
    startExperience();
  };
  // A tap before React hydrates would be lost; keep the buttons inert until then.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    if (gone) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [gone]);

  useEffect(() => {
    if (!opened) return;
    const id = window.setTimeout(() => setGone(true), reduce ? 500 : (DELAY + SWING) * 1000 + 100);
    return () => window.clearTimeout(id);
  }, [opened, reduce]);

  return (
    <AnimatePresence>
      {!gone && (
        <motion.div
          key="gate"
          role="dialog"
          aria-modal="true"
          aria-label="Wedding invitation"
          className="fixed inset-0 z-[100] bg-night/0"
          style={{ perspective: 1800 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Door side="left" open={opened} />
          <Door side="right" open={opened} />

          {!opened && (
            <div className="absolute right-4 top-4 z-20">
              <LangToggle />
            </div>
          )}

          <motion.div
            className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center text-ivory"
            animate={opened ? { opacity: 0, scale: 1.08 } : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: "easeIn" }}
          >
            <motion.div
              style={reduce ? undefined : { rotateX: cardRotateX, rotateY: cardRotateY, transformPerspective: 1000 }}
              className="relative flex flex-col items-center rounded-[28px] border border-gold/40 bg-night/85 px-7 pb-8 pt-7 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-sm">
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="k-caps text-[11px] tracking-[0.34em] text-gold-bright"
            >
              <Tx v={ui.familyInvites} />
            </motion.p>

            <motion.p
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.9 }}
              className="k-display mt-4 max-w-[16ch] text-4xl leading-[1.05] italic text-balance sm:text-5xl"
            >
              {guestName || <Tx v={ui.openGreeting} />}
            </motion.p>

            {/* The seal */}
            <motion.button
              type="button"
              onClick={open}
              disabled={opened || !hydrated}
              aria-busy={!hydrated}
              initial={reduce ? false : { opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.55, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              whileHover={reduce ? undefined : { scale: 1.04 }}
              whileTap={reduce ? undefined : { scale: 0.96 }}
              className="k-focus group relative mt-8 grid h-36 w-36 place-items-center rounded-full sm:h-40 sm:w-40"
              aria-label="Open the invitation"
            >
              <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,#a8283d,#6a1423_55%,#3a0a14)] shadow-[0_18px_50px_rgba(0,0,0,0.55),inset_0_2px_6px_rgba(255,255,255,0.18)]" />
              <span className="absolute inset-[7px] rounded-full border border-gold/70" />
              <span className="absolute inset-[13px] rounded-full border border-dashed border-gold/35" />
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute -inset-3 rounded-full border border-gold/40"
                  animate={{ scale: [1, 1.12], opacity: [0.7, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
                />
              )}
              <CardIcon
                name="ganesh-om"
                className="relative h-20 w-16 text-gold-bright drop-shadow"
              />
            </motion.button>

            <motion.div
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.8 }}
              className="mt-7"
            >
              <button
                type="button"
                onClick={open}
                disabled={opened || !hydrated}
              aria-busy={!hydrated}
                className="k-focus k-caps inline-flex min-h-12 items-center gap-3 rounded-full border border-gold/60 bg-gold/10 px-7 text-xs tracking-[0.22em] text-gold-bright backdrop-blur-sm transition hover:bg-gold hover:text-night"
              >
                <Tx v={ui.openInvite} />
              </button>
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-ivory/60">
                <Volume2 size={14} aria-hidden />
                <Tx v={ui.soundHint} />
              </p>
            </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
