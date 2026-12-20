"use client";

import { motion } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import { useEffect, useState } from "react";

import { tithi, toGujaratiDigits, type L } from "@/content/kankotri";
import type { CountdownTarget } from "@/lib/invitations/ceremony-types";
import { Tx, useWeddingExperience } from "@/components/invitation/WeddingExperience";
import { CardIcon, Eyebrow, Lattice } from "@/components/kankotri/primitives";

function useRemaining(iso: string) {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const target = new Date(iso).getTime();
    const tick = () => setMs(Math.max(0, target - Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [iso]);
  return ms;
}

const FLIP = 0.28; // seconds per half-flap

/** One half of a character: the top or bottom half of the glyph, clipped. */
function Half({ ch, half, shade = false }: { ch: string; half: "top" | "bottom"; shade?: boolean }) {
  return (
    <span
      className={`absolute inset-x-0 h-1/2 overflow-hidden bg-sindoor-deep ${half === "top" ? "rounded-t-[0.08em]" : "rounded-b-[0.08em]"}`}
      style={{ top: half === "top" ? 0 : "50%" }}
    >
      <span
        className="absolute inset-x-0 h-[200%] text-center"
        style={{ top: half === "top" ? 0 : "-100%", lineHeight: "1.1em" }}
      >
        {ch}
      </span>
      {shade && <span className="absolute inset-0 bg-black/25" />}
    </span>
  );
}

/**
 * Split-flap digit: the top half of the old number folds down over the
 * middle, then the bottom half of the new one lands, as on a station board.
 */
function Digit({ value }: { value: string }) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (value === shown) return;
    const id = window.setTimeout(() => setShown(value), reduce ? 0 : FLIP * 2000);
    return () => window.clearTimeout(id);
  }, [value, shown, reduce]);

  if (reduce) {
    return <span className="relative inline-block h-[1.1em] w-[0.62em] text-center align-bottom" style={{ lineHeight: "1.1em" }}>{value}</span>;
  }

  const flipping = value !== shown;
  return (
    <span className="relative mx-[0.02em] inline-block h-[1.1em] w-[0.62em] align-bottom" style={{ perspective: 240 }}>
      {/* Behind the flaps: new top half, old bottom half */}
      <Half ch={value} half="top" />
      <Half ch={flipping ? shown : value} half="bottom" />
      {flipping && (
        <>
          <motion.span
            key={`top-${shown}-${value}`}
            className="absolute inset-0"
            style={{ backfaceVisibility: "hidden" }}
            initial={{ rotateX: 0 }}
            animate={{ rotateX: -90 }}
            transition={{ duration: FLIP, ease: "easeIn" }}
          >
            <Half ch={shown} half="top" />
          </motion.span>
          <motion.span
            key={`bottom-${shown}-${value}`}
            className="absolute inset-0"
            style={{ backfaceVisibility: "hidden" }}
            initial={{ rotateX: 90 }}
            animate={{ rotateX: 0 }}
            transition={{ duration: FLIP, delay: FLIP, ease: "easeOut" }}
          >
            <Half ch={value} half="bottom" shade />
          </motion.span>
        </>
      )}
      {/* The hinge line across the middle */}
      <span aria-hidden className="absolute inset-x-[6%] top-1/2 h-px -translate-y-1/2 bg-black/35" />
    </span>
  );
}

function Unit({ n, label }: { n: number | null; label: L }) {
  const { lang } = useWeddingExperience();
  const raw = n === null ? "--" : String(n).padStart(2, "0");
  const text = lang === "gu" ? toGujaratiDigits(raw) : raw;
  return (
    <div className="flex flex-col items-center rounded-2xl border border-gold/35 bg-sindoor-deep/50 px-2 py-4 sm:px-6 sm:py-6">
      <span className="k-display text-[2.6rem] leading-none tabular-nums text-gold-bright sm:text-6xl" aria-hidden>
        {text.split("").map((c, i) => (
          <Digit key={i} value={c} />
        ))}
      </span>
      <span className="k-caps mt-2 text-[11px] tracking-[0.2em] text-ivory/75 sm:text-xs">
        <Tx v={label} />
      </span>
    </div>
  );
}

function Countdown({ target }: { target: CountdownTarget }) {
  const { lang } = useWeddingExperience();
  const ms = useRemaining(target.iso);

  const parts =
    ms === null
      ? null
      : {
          d: Math.floor(ms / 86_400_000),
          h: Math.floor(ms / 3_600_000) % 24,
          m: Math.floor(ms / 60_000) % 60,
          s: Math.floor(ms / 1000) % 60,
        };
  const done = ms === 0;

  return done ? (
    <p className="k-display text-center text-3xl italic text-gold-bright">
      <Tx v={tithi.begun} />
    </p>
  ) : (
    <>
      <div
        className="grid grid-cols-4 gap-2 sm:gap-4"
        role="timer"
        aria-live="off"
        aria-label={
          parts
            ? `${parts.d} days ${parts.h} hours ${parts.m} minutes until ${target.label.en}`
            : undefined
        }
      >
        <Unit n={parts?.d ?? null} label={tithi.units.days} />
        <Unit n={parts?.h ?? null} label={tithi.units.hours} />
        <Unit n={parts?.m ?? null} label={tithi.units.minutes} />
        <Unit n={parts?.s ?? null} label={tithi.units.seconds} />
      </div>
      <p className="mt-5 text-center text-sm text-ivory/80 sm:text-base">
        {lang === "en" && <>{tithi.until.en} </>}
        <span className="k-display text-lg italic text-gold-bright sm:text-xl">
          <Tx v={target.label} />
        </span>
        {lang === "gu" && <span lang="gu"> ને {tithi.until.gu}</span>}
        <span className="text-ivory/60"> · <Tx v={target.when} /></span>
      </p>
    </>
  );
}

export default function Tithi({ target, dates }: { target: CountdownTarget | null; dates: string[] }) {
  const reduce = useReduceMotion();
  const { lang } = useWeddingExperience();
  // Show only the wedding days this guest is invited to; if none of their
  // events fall on them (e.g. undated), show both wedding days.
  const mine = tithi.days.filter((d) => dates.includes(d.iso));
  const days = mine.length > 0 ? mine : tithi.days;

  return (
    <section aria-labelledby="tithi-title" className="relative bg-sindoor text-ivory">
      <Lattice />
      <div className="relative overflow-hidden px-5 py-20 sm:py-24">
        <CardIcon
          name="kalash"
          className="pointer-events-none absolute -left-10 top-10 h-64 w-48 text-gold/10 sm:left-6"
        />
        <CardIcon
          name="kalash"
          className="pointer-events-none absolute -right-10 bottom-10 h-64 w-48 text-gold/10 sm:right-6"
        />

        <div className="relative mx-auto max-w-5xl">
          <div className="flex justify-center">
            <Eyebrow v={days.length === 1 ? tithi.eyebrowOne : tithi.eyebrow} className="text-gold-bright" />
          </div>

          <h2 id="tithi-title" className="sr-only">
            {days.map((d) => d.date.en).join(" and ")} 2027
          </h2>

          {days.length === 1 ? (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10 flex flex-col items-center text-center"
            >
              <span className="k-display text-[6.5rem] leading-[0.8] text-gold-bright sm:text-[10rem]">
                {lang === "gu" ? toGujaratiDigits(days[0].day) : days[0].day}
              </span>
              <span className="mt-3 text-sm font-medium text-ivory sm:text-base">
                <Tx v={days[0].date} />
              </span>
              <span className="k-display text-base italic text-gold sm:text-lg">
                <Tx v={days[0].tithi} />
              </span>
            </motion.div>
          ) : (
            <div className="mt-10 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-10">
              {days.map((day, i) => (
                <motion.div
                  key={day.day}
                  initial={reduce ? false : { opacity: 0, x: i === 0 ? -30 : 30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className={`row-start-1 flex flex-col ${i === 0 ? "col-start-1 items-end text-right" : "col-start-3 items-start text-left"}`}
                >
                  <span className="k-display text-[5.5rem] leading-[0.8] text-gold-bright sm:text-[9rem]">
                    {lang === "gu" ? toGujaratiDigits(day.day) : day.day}
                  </span>
                  <span className="mt-3 text-sm font-medium text-ivory sm:text-base">
                    <Tx v={day.date} />
                  </span>
                  <span className="k-display text-base italic text-gold sm:text-lg">
                    <Tx v={day.tithi} />
                  </span>
                </motion.div>
              ))}
              <span
                aria-hidden
                className="k-display col-start-2 row-start-1 text-5xl italic text-rose sm:text-7xl"
              >
                &amp;
              </span>
            </div>
          )}

          <p className="k-caps mt-8 text-center text-[11px] tracking-[0.3em] text-ivory/70">
            <Tx v={tithi.samvat} />
          </p>

          <div className="mx-auto mt-14 max-w-3xl">
            {target && <Countdown target={target} />}
          </div>
        </div>
      </div>
      <Lattice />
    </section>
  );
}
