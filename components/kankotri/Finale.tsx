"use client";

import { motion, useInView, useScroll, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import Image from "next/image";
import { ArrowUp } from "lucide-react";
import { useRef, useState } from "react";

import { finale, saptapadi, ui, type L } from "@/content/kankotri";
import { Tx } from "@/components/invitation/WeddingExperience";
import { CardIcon, Lattice } from "@/components/kankotri/primitives";
import { SceneBoundary, useCan3D } from "@/components/kankotri/three/support";

// Downloaded only when a capable device nears the end of the page.
const PetalScene = dynamic(() => import("@/components/kankotri/three/PetalScene"), { ssr: false });

export default function Finale({ dates }: { dates: L }) {
  const reduce = useReduceMotion();
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // Elephants walk in from the edges and meet the couple's names in the middle
  const leftX = useTransform(scrollYProgress, [0, 0.85], reduce ? ["0%", "0%"] : ["-90%", "0%"]);
  const rightX = useTransform(scrollYProgress, [0, 0.85], reduce ? ["0%", "0%"] : ["90%", "0%"]);
  const bob = useTransform(scrollYProgress, [0, 0.2, 0.4, 0.6, 0.85], [0, -6, 0, -6, 0]);

  const can3D = useCan3D();
  const near = useInView(ref, { once: true, margin: "100% 0px 100% 0px" });
  const onScreen = useInView(ref);
  const [sceneFailed, setSceneFailed] = useState(false);
  const petals = can3D && !reduce && !sceneFailed && near;

  return (
    <footer ref={ref} className="k-sans relative overflow-hidden bg-night text-ivory">
      <Lattice tone="teal" />
      <div className="relative px-5 pb-10 pt-20 sm:pt-28">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background:radial-gradient(50%_60%_at_50%_100%,#175250_0%,transparent_70%)]"
        />
        {petals && (
          <motion.div
            className="pointer-events-none absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.5 }}
          >
            <SceneBoundary onError={() => setSceneFailed(true)}>
              <PetalScene running={onScreen} />
            </SceneBoundary>
          </motion.div>
        )}

        <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <CardIcon name="durga" label="Ma Durga" className="h-20 w-16 text-gold" />
          <p className="k-gu mt-5 whitespace-pre-line text-[15px] leading-relaxed text-gold-bright/90" lang="gu">
            {finale.shloka}
          </p>

          <motion.p
            initial={reduce ? false : { opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="k-script k-gold-text k-sheen mt-10 text-[3.4rem] leading-[1.2] sm:text-8xl"
          >
            <Tx v={saptapadi.signature} />
          </motion.p>
          <p className="k-caps mt-3 text-xs tracking-[0.34em] text-ivory/70">
            <Tx v={dates} />
          </p>
        </div>

        <div className="relative mx-auto mt-10 flex max-w-3xl items-end justify-between">
          <motion.div style={{ x: leftX, y: bob }} className="relative w-[42%] max-w-[300px]">
            <Image
              draggable={false}
              src="/kankotri/elephant.png"
              alt=""
              width={608}
              height={625}
              sizes="300px"
              className="h-auto w-full -scale-x-100 drop-shadow-[0_20px_30px_rgba(0,0,0,0.5)]"
            />
          </motion.div>
          <motion.div style={{ x: rightX, y: bob }} className="relative w-[42%] max-w-[300px]">
            <Image
              draggable={false}
              src="/kankotri/elephant.png"
              alt=""
              width={608}
              height={625}
              sizes="300px"
              className="h-auto w-full drop-shadow-[0_20px_30px_rgba(0,0,0,0.5)]"
            />
          </motion.div>
        </div>

        <div className="relative mx-auto mt-6 flex max-w-5xl flex-col items-center gap-4 border-t border-gold/20 pt-6 text-center text-sm text-ivory/60">
          <Tx v={finale.line} />
          <a
            href="#top"
            className="k-focus k-caps inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[11px] tracking-[0.24em] text-gold transition hover:text-gold-bright"
          >
            <ArrowUp size={14} aria-hidden />
            <Tx v={ui.backToTop} />
          </a>
        </div>
      </div>
    </footer>
  );
}
