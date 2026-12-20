"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import Image from "next/image";
import { useRef } from "react";

import { Tx } from "@/components/invitation/WeddingExperience";
import { ArchWindow, Eyebrow } from "@/components/kankotri/primitives";
import { Tilt3D, TiltGlare } from "@/components/kankotri/motion3d";

const PHOTOS = [
  { src: "/images/couple1.jpeg", alt: "Nishita and Mayur together" },
  { src: "/images/couple2.jpeg", alt: "Nishita and Mayur in traditional Gujarati dress" },
  { src: "/images/couple3.jpeg", alt: "Nishita and Mayur, a moment from their story" },
];

const copy = {
  eyebrow: { en: "Before forever", gu: "જીવનભરના સાથ પહેલાં" },
  title: { en: "A few of our moments", gu: "અમારી થોડી યાદો" },
};

export default function Moments() {
  const reduce = useReduceMotion();
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const lift = [
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [40, -40]),
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [90, -90]),
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [20, -20]),
  ];

  return (
    <section ref={ref} className="relative overflow-hidden bg-night px-5 py-20 text-ivory sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow v={copy.eyebrow} className="text-gold" />
            <h2 className="k-display mt-4 text-4xl leading-tight sm:text-6xl">
              <Tx v={copy.title} />
            </h2>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-3 gap-3 sm:gap-8">
          {PHOTOS.map((p, i) => (
            <motion.div key={p.src} style={{ y: lift[i] }} className={i === 1 ? "mt-10 sm:mt-20" : ""}>
              <Tilt3D max={10}>
              <ArchWindow className="aspect-[3/4.4] w-full">
                <motion.div
                  className="absolute inset-0"
                  whileHover={reduce ? undefined : { scale: 1.06 }}
                  transition={{ duration: 0.8 }}
                >
                  <Image
                    draggable={false}
                    src={p.src}
                    alt={p.alt}
                    fill
                    sizes="(min-width: 640px) 33vw, 33vw"
                    className="object-cover"
                  />
                </motion.div>
                <TiltGlare />
              </ArchWindow>
              </Tilt3D>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
