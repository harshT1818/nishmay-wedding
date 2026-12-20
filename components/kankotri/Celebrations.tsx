"use client";

import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import Image from "next/image";
import { CalendarPlus, ChevronDown, MapPin, ScrollText } from "lucide-react";
import { useId, useRef, useState } from "react";

import { formatMuhurat, ui, type Muhurat } from "@/content/kankotri";
import type { CeremonyView } from "@/lib/invitations/ceremony-types";
import { Tx, useWeddingExperience } from "@/components/invitation/WeddingExperience";
import { ArchWindow, CardIcon, Eyebrow } from "@/components/kankotri/primitives";
import { Tilt3D, TiltGlare } from "@/components/kankotri/motion3d";

/** Date and venue tiles fold down into place, like a card flap opening. */
const flap = (reduce: boolean, delay: number) =>
  reduce
    ? {}
    : {
        initial: { rotateX: -80, opacity: 0 },
        whileInView: { rotateX: 0, opacity: 1 },
        viewport: { once: true, amount: 0.6 },
        transition: { delay, duration: 0.9, ease: [0.16, 1, 0.3, 1] as const },
        style: { transformPerspective: 700, originY: 0 },
      };

const copy = {
  eyebrow: { en: "The celebrations", gu: "શુભ પ્રસંગો" },
  title: { en: "You're invited to", gu: "આપને આમંત્રણ છે" },
  intro: {
    en: "Every muhurat below is from the printed Kankotri. Tap a ritual to see what happens.",
    gu: "નીચેના બધા મુહૂર્ત કંકોત્રી મુજબ છે. વિધિ વિશે જાણવા તેના પર ટેપ કરો.",
  },
  chapter: { en: "Chapter", gu: "પ્રસંગ" },
  date: { en: "Date", gu: "તારીખ" },
  venue: { en: "Venue", gu: "શુભ સ્થળ" },
};

export function openKankotriPage(page: number) {
  window.dispatchEvent(new CustomEvent("kankotri:open", { detail: { page } }));
}

function TimelineItem({
  m,
  accent,
  open,
  onToggle,
  index,
}: {
  m: Muhurat;
  accent: string;
  open: boolean;
  onToggle: () => void;
  index: number;
}) {
  const { lang } = useWeddingExperience();
  const reduce = useReduceMotion();
  const panelId = useId();

  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, x: 18 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ delay: index * 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="relative pl-14 sm:pl-16"
    >
      {/* Node on the line */}
      <span
        aria-hidden
        className="absolute left-[19px] top-5 grid h-[18px] w-[18px] -translate-x-1/2 place-items-center rounded-full border-2 border-gold bg-night sm:left-[23px]"
      >
        <motion.span
          className="h-2 w-2 rounded-full bg-gold-bright"
          animate={{ scale: open ? 1 : 0.4, opacity: open ? 1 : 0.6 }}
        />
      </span>

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={`k-focus group flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors sm:gap-4 sm:px-5 ${
          open ? "border-gold/60 bg-white/[0.06]" : "border-white/10 hover:border-gold/40 hover:bg-white/[0.04]"
        }`}
      >
        {/* Wide screens: time in its own column */}
        <span className="hidden w-24 shrink-0 sm:block">
          <span
            className={`k-display block whitespace-nowrap leading-none text-gold-bright tabular-nums ${lang === "gu" ? "text-lg" : "text-2xl"}`}
            lang={lang === "gu" ? "gu" : undefined}
          >
            {formatMuhurat(m.time, lang)}
          </span>
        </span>
        <CardIcon
          name={m.icon}
          className="h-8 w-8 shrink-0 text-gold transition-transform duration-500 group-hover:scale-110 sm:h-10 sm:w-10"
        />
        <span className="min-w-0 flex-1">
          {/* Phones: time above the ritual so the name gets the full width */}
          <span
            className={`k-display block whitespace-nowrap leading-none text-gold-bright tabular-nums sm:hidden ${lang === "gu" ? "text-base" : "text-lg"}`}
            lang={lang === "gu" ? "gu" : undefined}
          >
            {formatMuhurat(m.time, lang)}
          </span>
          <span className="mt-1 block text-[15px] font-medium leading-snug text-ivory [overflow-wrap:anywhere] sm:mt-0 sm:text-lg">
            <Tx v={m.title} />
          </span>
        </span>
        <ChevronDown
          size={18}
          aria-hidden
          className={`shrink-0 text-gold transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <p
              className="mx-1 mt-2 border-l-2 py-1 pl-4 text-[15px] leading-relaxed text-ivory/80"
              style={{ borderColor: accent }}
            >
              <Tx v={m.note} />
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

function Timeline({ schedule, accent }: { schedule: Muhurat[]; accent: string }) {
  const ref = useRef<HTMLOListElement | null>(null);
  const reduce = useReduceMotion();
  const [open, setOpen] = useState<number | null>(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 60%"] });
  const grow = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  return (
    <ol ref={ref} className="relative space-y-3">
      <span aria-hidden className="absolute bottom-6 left-[19px] top-6 w-px bg-white/15 sm:left-[23px]" />
      <motion.span
        aria-hidden
        className="absolute bottom-6 left-[19px] top-6 w-px origin-top bg-gradient-to-b from-gold-bright to-gold sm:left-[23px]"
        style={{ scaleY: reduce ? 1 : grow }}
      />
      {schedule.map((m, i) => (
        <TimelineItem
          key={m.time + i}
          m={m}
          index={i}
          accent={accent}
          open={open === i}
          onToggle={() => setOpen(open === i ? null : i)}
        />
      ))}
    </ol>
  );
}

function Ceremony({ c, index }: { c: CeremonyView; index: number }) {
  const reduce = useReduceMotion();
  const chapter = String(index + 1).padStart(2, "0");

  return (
    <article
      id={`ceremony-${c.kind}-${index}`}
      aria-labelledby={`ceremony-title-${index}`}
      className="relative scroll-mt-20 rounded-[28px] border border-gold/25 text-ivory shadow-[0_30px_80px_rgba(0,0,0,0.35)]"
      style={{
        background: `linear-gradient(160deg, ${c.theme.accent} 0%, ${c.theme.accentDeep} 55%, #0a2625 100%)`,
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Art */}
        <div className="relative px-6 pt-6 lg:p-8">
          <div className="lg:sticky lg:top-24">
            <motion.div
              initial={reduce ? false : "hidden"}
              whileInView="shown"
              viewport={{ once: true, amount: 0.3 }}
            >
              <motion.div
                variants={{
                  hidden: { clipPath: "inset(100% 0 0 0)" },
                  shown: { clipPath: "inset(0% 0 0 0)" },
                }}
                transition={{ duration: 1.2, ease: [0.7, 0, 0.2, 1] }}
              >
              <Tilt3D max={6} className="mx-auto w-full max-w-md">
              <ArchWindow className="aspect-[4/3] w-full lg:aspect-[3/4]">
                <motion.div
                  className="absolute inset-0"
                  variants={{ hidden: { scale: 1.25 }, shown: { scale: 1 } }}
                  transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Image
                    draggable={false}
                    src={c.theme.art}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 40vw, 90vw"
                    className="object-cover"
                    style={{ objectPosition: c.theme.artPosition }}
                  />
                </motion.div>
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
                <TiltGlare />
              </ArchWindow>
              </Tilt3D>
              </motion.div>
            </motion.div>
            <div className="-mt-9 flex justify-center">
              <span
                className="relative grid h-[72px] w-[72px] place-items-center rounded-full border-2 border-gold shadow-lg"
                style={{ background: c.theme.accentDeep }}
              >
                <CardIcon name={c.theme.icon} className="h-11 w-11 text-gold-bright" />
              </span>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="px-6 pb-8 pt-6 sm:px-10 lg:py-12 lg:pl-4 lg:pr-12">
          <p className="k-caps text-[11px] tracking-[0.3em] text-gold">
            <Tx v={copy.chapter} /> {chapter}
          </p>
          <h3 id={`ceremony-title-${index}`} className="k-display mt-3 text-[2.4rem] leading-[1.02] sm:text-6xl">
            <Tx v={c.title} />
          </h3>
          {c.subtitle && (
            <p className="mt-3 text-[15px] text-ivory/75">
              <Tx v={c.subtitle} />
            </p>
          )}

          <dl className="mt-7 grid gap-3 sm:grid-cols-2">
            <motion.div {...flap(reduce, 0)} className="rounded-2xl border border-white/12 bg-black/15 p-4">
              <dt className="k-caps text-[11px] tracking-[0.26em] text-gold/90">
                <Tx v={c.tithi ?? copy.date} />
              </dt>
              <dd className="mt-1.5 text-base font-medium text-ivory">
                <Tx v={c.dateLabel} />
                {c.timeLabel && (
                  <span className="block text-ivory/75">
                    <Tx v={c.timeLabel} />
                  </span>
                )}
              </dd>
            </motion.div>
            <motion.div {...flap(reduce, 0.12)} className="rounded-2xl border border-white/12 bg-black/15 p-4">
              <dt className="k-caps flex items-center gap-1.5 text-[11px] tracking-[0.26em] text-gold/90">
                <MapPin size={12} aria-hidden /> <Tx v={copy.venue} />
              </dt>
              <dd className="mt-1.5">
                <span className="block text-base font-medium text-ivory">
                  <Tx v={c.venue.name} />
                </span>
                {c.venue.address && (
                  <span className="mt-0.5 block text-sm leading-snug text-ivory/70">
                    <Tx v={c.venue.address} />
                  </span>
                )}
              </dd>
            </motion.div>
          </dl>

          {c.schedule.length > 0 && (
            <div className="mt-8">
              <Timeline schedule={c.schedule} accent={c.theme.accent} />
            </div>
          )}

          {c.verse && (
            <blockquote className="k-display mt-8 border-l-2 border-gold/60 pl-5 text-xl italic leading-relaxed text-gold-bright/95">
              <Tx v={c.verse} />
            </blockquote>
          )}

          {(c.description || c.dressCode || c.instructions) && (
            <div className="mt-7 space-y-2 text-[15px] leading-relaxed text-ivory/80">
              {c.description && c.schedule.length === 0 && <p>{c.description}</p>}
              {c.dressCode && (
                <p>
                  <span className="k-caps mr-2 text-[11px] tracking-[0.24em] text-gold">
                    <Tx v={ui.dressCode} />
                  </span>
                  {c.dressCode}
                </p>
              )}
              {c.instructions && (
                <p>
                  <span className="k-caps mr-2 text-[11px] tracking-[0.24em] text-gold">
                    <Tx v={ui.note} />
                  </span>
                  {c.instructions}
                </p>
              )}
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            {c.venue.mapsUrl && (
              <a
                href={c.venue.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="k-focus inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-night transition hover:bg-gold-bright"
              >
                <MapPin size={16} aria-hidden />
                <Tx v={ui.directions} />
              </a>
            )}
            {c.calendarUrl && (
              <a
                href={c.calendarUrl}
                target="_blank"
                rel="noreferrer"
                className="k-focus inline-flex min-h-12 items-center gap-2 rounded-full border border-gold/60 px-5 text-sm font-semibold text-gold-bright transition hover:bg-gold/15"
              >
                <CalendarPlus size={16} aria-hidden />
                <Tx v={ui.addToCalendar} />
              </a>
            )}
            {c.cardPage && (
              <button
                type="button"
                onClick={() => openKankotriPage(c.cardPage!)}
                className="k-focus inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-sm font-medium text-ivory/80 underline decoration-gold/50 underline-offset-4 transition hover:text-ivory"
              >
                <ScrollText size={16} aria-hidden />
                <Tx v={ui.seeOnCard} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Celebrations({ items }: { items: CeremonyView[] }) {
  const reduce = useReduceMotion();

  if (items.length === 0) {
    return (
      <section id="celebrations" className="relative bg-night px-4 py-20 text-ivory sm:px-6 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <div className="flex justify-center">
            <Eyebrow v={copy.eyebrow} className="text-gold" />
          </div>
          <h2 className="k-display mt-4 text-[2.75rem] leading-[1.02] sm:text-6xl">
            <Tx v={copy.title} />
          </h2>
          <p className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-ivory/75">
            <Tx v={ui.noEvents} />
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="celebrations" className="relative bg-night px-4 py-20 text-ivory sm:px-6 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8">
          <div>
            <Eyebrow v={copy.eyebrow} className="text-gold" />
            <h2 className="k-display mt-4 text-[2.75rem] leading-[1.02] sm:text-7xl">
              <Tx v={copy.title} />
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ivory/70">
              <Tx v={copy.intro} />
            </p>
          </div>

          {items.length > 1 && (
            <nav aria-label="Jump to a ceremony" className="-mx-4 overflow-x-auto px-4 pb-1 no-scrollbar lg:mx-0 lg:overflow-visible lg:px-0">
              <ul className="flex gap-2 lg:flex-wrap">
                {items.map((c, i) => (
                  <li key={c.id}>
                    <a
                      href={`#ceremony-${c.kind}-${i}`}
                      className="k-focus flex min-h-12 items-center gap-2.5 whitespace-nowrap rounded-full border border-white/15 py-1.5 pl-1.5 pr-4 text-sm transition hover:border-gold/60 hover:bg-white/5"
                    >
                      <span
                        className="grid h-9 w-9 place-items-center rounded-full"
                        style={{ background: c.theme.accent }}
                      >
                        <CardIcon name={c.theme.icon} className="h-5 w-5 text-gold-bright" />
                      </span>
                      <Tx v={c.title} />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        <div className="mt-12 space-y-8 sm:space-y-12">
          {items.map((c, i) => (
            <motion.div
              key={c.id}
              initial={reduce ? false : { opacity: 0, y: 60, rotateX: 14 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformPerspective: 1600, originY: 0 }}
            >
              <Ceremony c={c} index={i} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
