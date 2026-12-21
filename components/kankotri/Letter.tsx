"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import Image from "next/image";
import { useRef } from "react";

import { letter, type L } from "@/content/kankotri";
import { Tx, useWeddingExperience } from "@/components/invitation/WeddingExperience";
import { CardIcon } from "@/components/kankotri/primitives";

function Line({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReduceMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function listEn(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * `ceremonies`: titles of the guest's ceremonies other than the wedding itself.
 * A guest invited to the wedding (Mangal Parinay) reads the card's text as
 * printed; anyone else is told only about their own ceremonies.
 */
export default function Letter({
  guestName,
  hasWedding,
  ceremonies,
}: {
  guestName: string;
  hasWedding: boolean;
  ceremonies: L[];
}) {
  const joined: L = {
    en: listEn(ceremonies.map((c) => c.en)),
    gu: ceremonies.map((c) => c.gu).join(", "),
  };
  const reduce = useReduceMotion();
  const { lang } = useWeddingExperience();
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-4%", "4%"]);

  return (
    <section
      ref={ref}
      id="invitation"
      className="relative isolate overflow-hidden bg-[#e9cdb6] px-6 py-24 text-sindoor sm:py-28"
    >
      <motion.div aria-hidden className="absolute inset-[-5%] -z-10" style={{ y: bgY }}>
        <Image
          draggable={false}
          src="/kankotri/palace-stage.jpg"
          alt=""
          fill
          sizes="(max-aspect-ratio: 1/1) 170vh, 110vw"
          className="object-cover object-[50%_60%]"
        />
      </motion.div>
      {/* Soft paper glow behind the text column keeps it readable over the art */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 [background:radial-gradient(30%_44%_at_50%_52%,rgba(244,224,206,0.8)_0%,rgba(244,224,206,0.3)_60%,transparent_100%)] max-sm:[background:radial-gradient(62%_50%_at_50%_50%,rgba(244,224,206,0.78)_0%,rgba(244,224,206,0.25)_65%,transparent_100%)]"
      />

      {/* Frame the stage: deep edges so it reads as a lit scene, not a cream page */}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-sindoor-deep/85 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-night to-transparent" />
      <div aria-hidden className="absolute inset-0 -z-10 [background:radial-gradient(120%_90%_at_50%_50%,transparent_55%,rgba(10,38,37,0.55)_100%)]" />

      <div className="mx-auto flex min-h-[78svh] max-w-[25rem] flex-col items-center justify-center text-center">
        <Line>
          <p className="k-caps text-base font-semibold tracking-[0.3em] text-sindoor-deep sm:text-lg">
            <Tx v={letter.eyebrow} />
          </p>
        </Line>

        {/* The card's blank line, filled in for this guest */}
        {/* Observed on the wrapper: a fully clipped element never counts as "in view" */}
        <motion.div
          className="mt-6 w-full"
          initial={reduce ? false : "hidden"}
          whileInView="shown"
          viewport={{ once: true, amount: 0.6 }}
        >
          <p className="k-display text-lg italic text-sindoor-deep">
            <Tx v={letter.dear} />
          </p>
          <motion.p
            className="k-display mt-1 px-2 pb-1 text-[2.4rem] font-semibold italic leading-tight text-sindoor sm:text-5xl"
            variants={{
              hidden: { clipPath: "inset(0 100% 0 0)" },
              shown: { clipPath: "inset(0 0% 0 0)" },
            }}
            transition={{ duration: 1.8, ease: [0.45, 0, 0.2, 1], delay: 0.2 }}
          >
            {guestName || <Tx v={letter.openName} />}
          </motion.p>
          <motion.div
            aria-hidden
            className="mx-auto h-px bg-sindoor/40"
            variants={{ hidden: { width: "0%" }, shown: { width: "85%" } }}
            transition={{ duration: 1.4, delay: 0.1 }}
          />
        </motion.div>

        <Line delay={0.2} className="mt-7">
          <p className="text-[15px] leading-relaxed text-ink/80">
            <Tx v={letter.grace} />
          </p>
        </Line>

        <Line delay={0.25} className="mt-3">
          <p className="k-display text-xl font-semibold text-sindoor sm:text-2xl">
            <Tx v={letter.brideParents} />
          </p>
          <p className="mt-1 text-[15px] text-ink/80">
            <Tx v={hasWedding ? letter.invite : letter.inviteOther} />
          </p>
        </Line>

        <Line delay={0.3} className="mt-6 flex items-center gap-4">
          <span aria-hidden className="h-px w-10 bg-sindoor/40" />
          <CardIcon name="couple-garland" className="h-16 w-16 text-sindoor" />
          <span aria-hidden className="h-px w-10 bg-sindoor/40" />
        </Line>

        <Line delay={0.35} className="mt-4">
          <h2 className="k-caps text-[2.6rem] font-semibold leading-none tracking-[0.06em] text-sindoor sm:text-5xl">
            <Tx v={letter.bride} />
          </h2>
          <p className={`k-display my-2 text-xl italic text-ink/70 ${lang === "gu" ? "text-base not-italic" : ""}`}>
            <Tx v={letter.with} />
          </p>
          <p className="k-caps text-[2.6rem] font-semibold leading-none tracking-[0.06em] text-sindoor sm:text-5xl">
            <Tx v={letter.groom} />
          </p>
          <p className="mt-3 text-sm text-ink/75">
            <Tx v={letter.groomParents} />
          </p>
        </Line>

        <Line delay={0.38} className="mt-5">
          <p className="k-display text-lg italic text-sindoor-deep sm:text-xl">
            {hasWedding || ceremonies.length === 0 ? (
              <Tx v={letter.fixedOn} />
            ) : (
              <Tx
                v={{
                  en: `${letter.joinUs.en} ${joined.en}${letter.joinUsEnd.en}`,
                  gu: `${letter.joinUs.gu} ${joined.gu} ${letter.joinUsEnd.gu}`,
                }}
              />
            )}
          </p>
        </Line>

        <Line delay={0.4} className="mt-7">
          <p className="text-[15px] leading-relaxed text-ink/80">
            <Tx v={hasWedding || ceremonies.length === 0 ? letter.request : letter.requestOther} />
          </p>
        </Line>

        <Line delay={0.45} className="mt-7 border-t border-sindoor/25 pt-6">
          <p className="k-display text-lg italic leading-relaxed text-sindoor sm:text-xl">
            <Tx v={letter.verse} />
          </p>
        </Line>
      </div>
    </section>
  );
}
