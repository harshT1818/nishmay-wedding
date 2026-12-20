"use client";

import { motion } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";

import { family, type IconName, type L } from "@/content/kankotri";
import { Tx } from "@/components/invitation/WeddingExperience";
import { CardIcon, Eyebrow, Lattice } from "@/components/kankotri/primitives";

function Diya() {
  const reduce = useReduceMotion();
  return (
    <span aria-hidden className="relative inline-block h-12 w-14">
      <motion.span
        className="absolute bottom-[18px] left-1/2 h-6 w-3 -translate-x-1/2 rounded-[50%_50%_50%_50%/65%_65%_35%_35%] bg-gradient-to-t from-[#f08a24] via-[#ffd27a] to-[#fff6d8] shadow-[0_0_18px_6px_rgba(255,190,90,0.45)]"
        animate={reduce ? undefined : { scaleY: [1, 1.12, 0.95, 1], rotate: [-2, 2, -1, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "50% 100%" }}
      />
      <span className="absolute bottom-0 left-1/2 h-5 w-14 -translate-x-1/2 rounded-b-full bg-gradient-to-b from-gold to-gold-deep" />
    </span>
  );
}

function ParentCard({ side, names, icon, delay, extra }: { side: L; names: L; icon: IconName; delay: number; extra?: { label: L; names: L[] } }) {
  const reduce = useReduceMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="relative flex flex-col items-center rounded-[24px] border border-gold/30 bg-sindoor-deep/60 px-6 py-8 text-center"
    >
      <CardIcon name={icon} className="h-14 w-12 text-gold" />
      <p className="k-caps mt-4 text-[11px] tracking-[0.3em] text-gold">
        <Tx v={side} />
      </p>
      <p className="k-display mt-3 text-2xl leading-snug text-ivory sm:text-[1.7rem]">
        <Tx v={names} />
      </p>
      {extra && (
        <div className="mt-5 border-t border-gold/20 pt-4">
          <p className="k-caps text-[11px] tracking-[0.3em] text-gold">
            <Tx v={extra.label} />
          </p>
          {extra.names.map((n, i) => (
            <p key={i} className="k-display mt-2 text-xl leading-snug text-ivory sm:text-2xl">
              <Tx v={n} />
            </p>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default function Family() {
  const reduce = useReduceMotion();
  return (
    <section id="family" className="relative bg-maroon text-ivory">
      <Lattice />
      <div className="px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {family.deities.map((d, i) => (
              <span key={i} className="text-xs text-gold/80">
                ॥ <Tx v={d} /> ॥
              </span>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Eyebrow v={family.eyebrow} className="justify-center text-gold" />
            <h2 className="k-display mt-4 text-[2.75rem] leading-tight sm:text-7xl">
              <Tx v={family.title} />
            </h2>
          </div>

          {/* Divya Ashish - remembered gently */}
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 1.2 }}
            className="mx-auto mt-12 max-w-2xl rounded-[28px] border border-gold/25 bg-black/15 px-6 py-10 text-center"
          >
            <Diya />
            <p className="k-caps mt-4 text-xs tracking-[0.3em] text-gold-bright">
              <Tx v={family.blessingsTitle} />
            </p>
            <p className="mt-1 text-sm text-ivory/60">
              <Tx v={family.blessingsNote} />
            </p>
            <ul className="mt-6 space-y-2">
              {family.elders.map((g, i) => (
                <li key={i} className="k-display text-2xl text-ivory sm:text-[1.7rem]">
                  <Tx v={g} />
                </li>
              ))}
            </ul>
          </motion.div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <ParentCard
              side={family.brideSide}
              names={family.brideParents}
              icon="kalash"
              delay={0}
              extra={{ label: family.brideBrother, names: [family.brideBrotherName] }}
            />
            <ParentCard
              side={family.groomSide}
              names={family.groomParents}
              icon="shehnai-player"
              delay={0.12}
              extra={{ label: family.groomBrothers, names: family.groomBrotherNames }}
            />
          </div>
        </div>
      </div>
      <Lattice />
    </section>
  );
}
