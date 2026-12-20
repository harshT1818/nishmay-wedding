"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReduceMotion } from "@/components/kankotri/useReduceMotion";
import Image from "next/image";
import { Check, Loader2 } from "lucide-react";
import { useState } from "react";

import { rsvpCopy } from "@/content/kankotri";
import { Tx, useT } from "@/components/invitation/WeddingExperience";
import { CardIcon } from "@/components/kankotri/primitives";

type RSVPStatus = "attending" | "not_attending" | null;

const BURST = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2;
  const dist = 120 + ((i * 37) % 90);
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 40,
    r: (i * 47) % 360,
    c: ["#e8a598", "#f0cf86", "#c2485a", "#d4aa5a"][i % 4],
  };
});

function PetalBurst() {
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-12">
      {BURST.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block h-3 w-2.5 rounded-[60%_0_60%_0]"
          style={{ background: p.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 160], opacity: [1, 1, 0], rotate: p.r + 180, scale: 1 }}
          transition={{ duration: 1.8, ease: "easeOut", times: [0, 0.4, 1] }}
        />
      ))}
    </div>
  );
}

export default function RSVPPanel({
  token,
  initialStatus,
  demo = false,
}: {
  token: string;
  initialStatus: RSVPStatus;
  /** Dev-only sample invitation: never call the API (a demo token can match a real DB invitation). */
  demo?: boolean;
}) {
  const reduce = useReduceMotion();
  const t = useT();
  const [status, setStatus] = useState<RSVPStatus>(initialStatus);
  const [saved, setSaved] = useState(initialStatus !== null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState<RSVPStatus>(null);
  const [error, setError] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  async function submit(next: Exclude<RSVPStatus, null>) {
    if (loading) return;
    setLoading(next);
    setError(null);
    try {
      if (demo) {
        await new Promise((resolve) => window.setTimeout(resolve, 500));
        setStatus(next);
        setSaved(true);
        setEditing(false);
        setCelebrate(next === "attending" && !reduce);
        return;
      }
      const response = await fetch(`/api/rsvp/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!response.ok) {
        // The API's own message is for us, not guests (it can carry database detail).
        const data = await response.json().catch(() => ({}));
        console.error("RSVP failed", response.status, data.error);
        throw new Error("rsvp-failed");
      }
      setStatus(next);
      setSaved(true);
      setEditing(false);
      setCelebrate(next === "attending" && !reduce);
    } catch {
      setError(t(rsvpCopy.error));
    } finally {
      setLoading(null);
    }
  }

  const showChoices = !saved || editing;

  return (
    <section id="rsvp" className="relative overflow-hidden bg-teal px-4 py-20 sm:py-28">
      <div className="k-jaali pointer-events-none absolute inset-0 opacity-50" aria-hidden />

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 40, rotate: -1.5 }}
        whileInView={{ opacity: 1, y: 0, rotate: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto max-w-2xl rounded-[6px] bg-[#f1d9c3] p-2 shadow-[0_40px_100px_rgba(0,0,0,0.5)]"
      >
        {/* Card stock: the Saptapadi page's palace wash, framed in gold */}
        <div className="relative overflow-hidden rounded-[3px] border-2 border-gold-deep/70">
          <Image
            draggable={false}
            src="/kankotri/stationery-7.jpg"
            alt=""
            fill
            sizes="(min-width: 768px) 672px, 100vw"
            className="object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-[#f4e0ce]/55" />
          <div className="k-lattice relative" aria-hidden />

          <div className="relative px-5 py-12 text-center text-sindoor sm:px-12 sm:py-14">
            {celebrate && <PetalBurst />}
            <CardIcon name="ganesh-seated" className="h-14 w-12 text-sindoor" />
            <p className="k-caps mt-4 text-[11px] tracking-[0.34em] text-sindoor/80">
              <Tx v={rsvpCopy.eyebrow} />
            </p>
            <h2 className="k-display mt-3 text-[2.6rem] font-semibold leading-tight sm:text-6xl">
              <Tx v={rsvpCopy.title} />
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-[15px] text-ink/75">
              <Tx v={rsvpCopy.intro} />
            </p>

            <div className="mt-9">
              <AnimatePresence mode="wait">
                {showChoices ? (
                  <motion.div
                    key="choices"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.35 }}
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <motion.button
                        type="button"
                        disabled={loading !== null}
                        onClick={() => submit("attending")}
                        whileTap={reduce ? undefined : { scale: 0.97 }}
                        className={`k-focus group relative flex min-h-[96px] flex-col items-center justify-center gap-1 rounded-2xl bg-sindoor px-5 py-5 text-ivory shadow-[0_12px_30px_rgba(140,28,46,0.35)] transition hover:bg-[#a0223a] disabled:opacity-70 ${
                          editing && status === "attending" ? "ring-2 ring-gold ring-offset-2 ring-offset-[#f1d9c3]" : ""
                        }`}
                      >
                        <span className="flex items-center gap-2 text-lg font-semibold">
                          {loading === "attending" ? <Loader2 size={18} className="animate-spin" /> : <CardIcon name="hast-melap" className="h-6 w-14 text-gold-bright" />}
                        </span>
                        <span className="k-display text-2xl font-semibold"><Tx v={rsvpCopy.yes} /></span>
                        <span className="text-xs text-ivory/75"><Tx v={rsvpCopy.yesSub} /></span>
                      </motion.button>

                      <motion.button
                        type="button"
                        disabled={loading !== null}
                        onClick={() => submit("not_attending")}
                        whileTap={reduce ? undefined : { scale: 0.97 }}
                        className={`k-focus flex min-h-[96px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-sindoor/40 bg-white/30 px-5 py-5 text-sindoor transition hover:border-sindoor hover:bg-white/50 disabled:opacity-70 ${
                          editing && status === "not_attending" ? "ring-2 ring-gold ring-offset-2 ring-offset-[#f1d9c3]" : ""
                        }`}
                      >
                        {loading === "not_attending" && <Loader2 size={18} className="animate-spin" />}
                        <span className="k-display text-2xl font-semibold"><Tx v={rsvpCopy.no} /></span>
                        <span className="text-xs text-ink/70"><Tx v={rsvpCopy.noSub} /></span>
                      </motion.button>
                    </div>

                    {editing && (
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="k-focus mt-4 min-h-11 rounded-full px-4 text-sm text-ink/70 underline underline-offset-4 hover:text-sindoor"
                      >
                        <Tx v={rsvpCopy.keep} />
                      </button>
                    )}
                    <p className="sr-only" aria-live="polite">
                      {loading ? t(rsvpCopy.saving) : ""}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="saved"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    aria-live="polite"
                  >
                    <motion.span
                      initial={reduce ? false : { scale: 0, rotate: -40 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.1 }}
                      className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sindoor text-gold-bright shadow-lg"
                    >
                      <Check size={28} strokeWidth={2.2} />
                    </motion.span>
                    <p className="k-display mt-5 text-3xl font-semibold sm:text-4xl">
                      <Tx v={status === "attending" ? rsvpCopy.savedYes : rsvpCopy.savedNo} />
                    </p>
                    <p className="mt-2 text-[15px] text-ink/75">
                      <Tx v={status === "attending" ? rsvpCopy.savedYesSub : rsvpCopy.savedNoSub} />
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(true);
                        setCelebrate(false);
                      }}
                      className="k-focus mt-6 min-h-11 rounded-full border border-sindoor/40 px-5 text-sm font-medium text-sindoor transition hover:bg-sindoor hover:text-ivory"
                    >
                      <Tx v={rsvpCopy.change} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <p role="alert" className="mx-auto mt-5 max-w-sm rounded-xl bg-sindoor/10 px-4 py-3 text-sm text-sindoor">
                  {error}
                </p>
              )}
            </div>
          </div>

          <div className="k-lattice relative" aria-hidden />
        </div>
      </motion.div>
    </section>
  );
}
