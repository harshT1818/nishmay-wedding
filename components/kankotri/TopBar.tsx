"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";

import { ui, type Lang } from "@/content/kankotri";
import {
  Tx,
  useWeddingExperience,
} from "@/components/invitation/WeddingExperience";

export function LangToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useWeddingExperience();
  const options: { value: Lang; label: string; aria: string }[] = [
    { value: "en", label: "EN", aria: "English" },
    { value: "gu", label: "ગુ", aria: "ગુજરાતી (Gujarati)" },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className={`relative flex h-11 items-center rounded-full border border-gold/40 bg-night/60 p-1 backdrop-blur ${className}`}
    >
      {options.map((o) => {
        const active = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.aria}
            onClick={() => setLang(o.value)}
            className={`k-focus relative z-10 h-9 min-w-11 rounded-full px-3 text-xs font-semibold transition-colors ${
              active ? "text-night" : "text-ivory/75 hover:text-ivory"
            }`}
          >
            {active && (
              <motion.span
                layoutId="lang-pill"
                className="absolute inset-0 -z-10 rounded-full bg-gold"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span lang={o.value === "gu" ? "gu" : undefined}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function MusicButton({ className = "" }: { className?: string }) {
  const { musicOn, toggleMusic, lang } = useWeddingExperience();
  const label = musicOn ? ui.musicOn : ui.musicOff;
  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-pressed={musicOn}
      aria-label={label[lang]}
      title={label[lang]}
      className={`k-focus grid h-11 w-11 place-items-center rounded-full border border-gold/40 bg-night/60 text-gold-bright backdrop-blur transition hover:bg-gold/15 ${className}`}
    >
      {musicOn ? <Volume2 size={17} aria-hidden /> : <VolumeX size={17} aria-hidden />}
    </button>
  );
}

const SECTIONS = [
  { id: "invitation", label: ui.nav.invitation },
  { id: "celebrations", label: ui.nav.celebrations },
  { id: "saptapadi", label: ui.nav.saptapadi },
  { id: "family", label: ui.nav.family },
  { id: "kankotri", label: ui.nav.kankotri },
];

export default function TopBar({ showRsvp = true }: { showRsvp?: boolean }) {
  const { opened } = useWeddingExperience();
  const reduce = useReduceMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useMotionValueEvent(scrollY, "change", (y) => {
    setVisible(y > window.innerHeight * 0.7);
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Before scrolling: just the language toggle, top-right over the hero */}
      <AnimatePresence>
        {opened && !visible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.4 }}
            className="fixed right-4 top-4 z-50 flex gap-2"
          >
            <LangToggle />
            <MusicButton />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {visible && (
          <motion.header
            initial={reduce ? { opacity: 0 } : { y: -80 }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: -80 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 top-0 z-50 border-b border-gold/25 bg-night/85 text-ivory backdrop-blur-md"
          >
            <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
              <a
                href="#top"
                className="k-focus k-caps flex min-h-10 items-center gap-1.5 rounded text-sm tracking-[0.2em] text-gold-bright"
                aria-label="Back to top"
              >
                N<span aria-hidden className="text-[10px] text-rose">✦</span>M
              </a>

              <nav aria-label="Sections" className="mx-auto hidden md:block">
                <ul className="flex items-center gap-1">
                  {SECTIONS.map((s) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        aria-current={active === s.id ? "true" : undefined}
                        className={`k-focus relative block rounded-full px-3.5 py-2.5 text-[13px] transition-colors ${
                          active === s.id ? "text-gold-bright" : "text-ivory/70 hover:text-ivory"
                        }`}
                      >
                        <Tx v={s.label} />
                        {active === s.id && (
                          <motion.span
                            layoutId="nav-dot"
                            className="absolute inset-x-3 -bottom-0.5 h-px bg-gold"
                          />
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="ml-auto flex items-center gap-2 md:ml-0">
                <LangToggle />
                <MusicButton />
                {showRsvp && (
                <a
                  href="#rsvp"
                  className="k-focus k-caps h-10 items-center rounded-full bg-gold px-4 sm:px-5 text-[11px] font-semibold tracking-[0.18em] text-night transition hover:bg-gold-bright inline-flex"
                >
                  <Tx v={ui.nav.rsvp} />
                </a>
                )}
              </div>
            </div>
            <motion.div
              aria-hidden
              className="h-[2px] origin-left bg-gradient-to-r from-gold-deep via-gold-bright to-rose"
              style={{ scaleX: progress }}
            />
          </motion.header>
        )}
      </AnimatePresence>
    </>
  );
}
