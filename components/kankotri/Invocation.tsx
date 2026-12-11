"use client";

import { motion } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";

import { invocation } from "@/content/kankotri";
import { Tx } from "@/components/invitation/WeddingExperience";
import { CardIcon } from "@/components/kankotri/primitives";

export default function Invocation() {
  const reduce = useReduceMotion();

  return (
    <section
      aria-label="Invocation"
      className="relative overflow-hidden bg-sindoor-deep px-6 py-20 text-center text-ivory sm:py-28"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(60%_55%_at_50%_30%,#8c1c2e_0%,transparent_70%)]"
      />

      <div className="relative mx-auto max-w-3xl">
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.85 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto grid h-32 w-32 place-items-center"
        >
          {!reduce && (
            <motion.svg
              aria-hidden
              viewBox="0 0 100 100"
              className="absolute inset-0 h-full w-full text-gold/60"
              animate={{ rotate: 360 }}
              transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
            >
              {Array.from({ length: 24 }, (_, i) => (
                <line
                  key={i}
                  x1="50"
                  y1="2"
                  x2="50"
                  y2={i % 2 ? "8" : "12"}
                  stroke="currentColor"
                  strokeWidth="0.8"
                  transform={`rotate(${i * 15} 50 50)`}
                />
              ))}
            </motion.svg>
          )}
          <span className="absolute inset-4 rounded-full bg-gold/10 blur-xl" />
          <CardIcon name="ganesh-red" label="Shri Ganesh" className="relative h-16 w-14 text-gold-bright" />
        </motion.div>

        <p className="k-caps mt-8 text-[11px] tracking-[0.34em] text-gold">
          <Tx v={invocation.eyebrow} />
        </p>

        <div className="k-sanskrit mt-7 space-y-2 text-[clamp(1.35rem,4.6vw,2.4rem)] leading-snug text-gold-bright">
          {invocation.shloka.map((line, li) => (
            <p key={li} lang="sa">
              {line.split(" ").map((word, wi) => (
                <motion.span
                  key={wi}
                  className="inline-block"
                  initial={reduce ? false : { opacity: 0, y: 14, filter: "blur(6px)" }}
                  whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  viewport={{ once: true, amount: 0.8 }}
                  transition={{ delay: li * 0.5 + wi * 0.12, duration: 0.7 }}
                >
                  {word}&nbsp;
                </motion.span>
              ))}
            </p>
          ))}
        </div>

        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ delay: 1.4, duration: 1 }}
          className="k-display mx-auto mt-8 max-w-xl text-lg italic leading-relaxed text-ivory/75 sm:text-xl"
        >
          <Tx v={invocation.meaning} />
        </motion.p>
      </div>
    </section>
  );
}
