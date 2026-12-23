import "server-only";

import { ceremonies, resolveEventKind } from "@/content/ceremonies.server";
import {
  eventNamesGu,
  eventThemes,
  formatMuhurat,
  toGujaratiDigits,
  ui,
  type L,
} from "@/content/kankotri";
import type { CeremonyView, CountdownTarget } from "@/lib/invitations/ceremony-types";
import type { WeddingEvent } from "@/types/invitation";

/*
 * DATA PRECEDENCE - one rule, applied field by field:
 *
 *   The events table wins whenever it has a value. The printed card fills
 *   the gaps, and supplies what the table cannot hold.
 *
 *   field                 source
 *   ────────────────────  ─────────────────────────────────────────────────
 *   date                  DB `date`, else card
 *   start time            DB `start_time`, else the card's first muhurat
 *   venue / address       DB `venue_name` / `address`, else card
 *   maps link             DB `maps_url`, else a search for the venue
 *   dress code, notes     DB only
 *   title (EN/GU)         card (the DB `name` is an admin label)
 *   muhurats, tithi,      card only - tithi is hidden if the DB date no
 *   Gujarati venue,       longer matches the printed date; Gujarati venue
 *   verse                 text is used only while the DB venue matches it
 *
 * Any disagreement between the two is logged once per server process, so a
 * stale card value can never silently override an admin's edit.
 */

const TZ_OFFSET = "+05:30"; // Asia/Kolkata, no DST

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_GU = ["જાન્યુઆરી", "ફેબ્રુઆરી", "માર્ચ", "એપ્રિલ", "મે", "જૂન", "જુલાઈ", "ઓગસ્ટ", "સપ્ટેમ્બર", "ઓક્ટોબર", "નવેમ્બર", "ડિસેમ્બર"];
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_GU = ["રવિવાર", "સોમવાર", "મંગળવાર", "બુધવાર", "ગુરુવાર", "શુક્રવાર", "શનિવાર"];

/** A calendar date (already in IST) - weekday computed without any timezone. */
export function formatDateL(iso: string): L {
  const [y, m, d] = iso.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return {
    en: `${DAYS_EN[weekday]}, ${d} ${MONTHS_EN[m - 1]} ${y}`,
    gu: `${DAYS_GU[weekday]}, ${toGujaratiDigits(String(d))} ${MONTHS_GU[m - 1]} ${toGujaratiDigits(String(y))}`,
  };
}

const warned = new Set<string>();
function drift(eventSlug: string, field: string, db: string, card: string) {
  const key = `${eventSlug}:${field}`;
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(
    `[kankotri] "${eventSlug}" ${field}: events table has "${db}", printed card has "${card}". Showing the events table value.`,
  );
}

const normalise = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Directions to the venue from wherever the guest is: no origin, ever. */
function mapsSearch(query: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

function calStamp(isoDate: string, time: string) {
  return `${isoDate.replaceAll("-", "")}T${time.replace(":", "")}00`;
}

function addHours(time: string, hours: number) {
  const [h, m] = time.split(":").map(Number);
  const total = Math.min(h * 60 + m + hours * 60, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function calendarUrl(opts: {
  title: string;
  isoDate: string;
  start: string;
  end: string;
  location: string;
  details: string;
}) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: opts.title,
    dates: `${calStamp(opts.isoDate, opts.start)}/${calStamp(opts.isoDate, opts.end)}`,
    ctz: "Asia/Kolkata",
    location: opts.location,
    details: opts.details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const same = (text: string): L => ({ en: text, gu: text });

export function buildCeremonies(events: WeddingEvent[]): CeremonyView[] {
  return events.map((event) => {
    const kind = resolveEventKind(event.slug, event.name);
    const theme = eventThemes[kind];
    const card =
      kind === "mangalik" || kind === "sangeet" || kind === "parinay"
        ? ceremonies[kind]
        : undefined;
    const label = event.slug ?? event.name;

    // ---- date & time -------------------------------------------------
    const isoDate = event.isoDate ?? card?.date;
    const dateMatchesCard = Boolean(card && isoDate === card.date);
    if (card && event.isoDate && event.isoDate !== card.date) {
      drift(label, "date", event.isoDate, card.date);
    }
    const startTime = event.startTime ?? card?.schedule[0]?.time;
    if (card && event.startTime && event.startTime !== card.schedule[0]?.time) {
      drift(label, "start time", event.startTime, card.schedule[0].time);
    }

    // ---- venue ---------------------------------------------------------
    let venueName: L;
    if (event.venue) {
      const matches = card && normalise(event.venue) === normalise(card.venue.name.en);
      if (card && !matches) drift(label, "venue", event.venue, card.venue.name.en);
      venueName = matches ? card!.venue.name : same(event.venue);
    } else if (card) {
      venueName = card.venue.name;
    } else {
      venueName = event.location ? same(event.location) : ui.venueTbd;
    }
    const address: L | undefined = event.address
      ? same(event.address)
      : card
        ? card.venue.address
        : event.venue && event.location
          ? same(event.location)
          : undefined;
    const mapsQuery = [venueName.en, address?.en ?? event.location].filter(Boolean).join(", ");
    const mapsUrl =
      event.mapsUrl ||
      (event.venue || event.address || card ? mapsSearch(mapsQuery) : undefined);

    // ---- labels ----------------------------------------------------------
    const title: L = card ? card.title : { en: event.name, gu: eventNamesGu[kind] ?? event.name };
    const dateLabel = isoDate ? formatDateL(isoDate) : ui.dateTbd;
    // Card ceremonies show their muhurats instead of a single time
    const timeLabel: L | undefined =
      card && card.schedule.length > 0
        ? undefined
        : startTime
          ? { en: formatMuhurat(startTime, "en"), gu: formatMuhurat(startTime, "gu") }
          : ui.timeTbd;

    const startsAt = isoDate && startTime ? `${isoDate}T${startTime}:00${TZ_OFFSET}` : undefined;
    const endTime = card && dateMatchesCard ? card.endTime : startTime ? addHours(startTime, 3) : undefined;

    return {
      id: event.id,
      kind,
      title,
      subtitle: card?.subtitle,
      dateLabel,
      tithi: dateMatchesCard ? card!.tithi : undefined,
      timeLabel,
      venue: { name: venueName, address, mapsUrl },
      schedule: card?.schedule ?? [],
      verse: card?.verse,
      cardPage: card?.cardPage,
      description: event.description,
      dressCode: event.dressCode,
      instructions: event.instructions,
      startsAt,
      calendarUrl:
        isoDate && startTime && endTime
          ? calendarUrl({
              title: `${title.en} · Nishita & Mayur`,
              isoDate,
              start: startTime,
              end: endTime,
              location: [venueName.en, address?.en].filter(Boolean).join(", "),
              details: card
                ? card.schedule.map((m) => `${formatMuhurat(m.time, "en")} - ${m.title.en}`).join("\n")
                : (event.description ?? ""),
            })
          : undefined,
      theme,
    } satisfies CeremonyView;
  });
}

/**
 * Wedding guests count down to Hast Melap (5:39 pm, 15 Feb). Everyone else
 * counts down to their first ceremony with a known date and time. Guests with
 * nothing scheduled yet get no countdown at all.
 */
export function countdownTarget(views: CeremonyView[]): CountdownTarget | null {
  const wedding = views.find((v) => v.kind === "parinay");
  const hastMelap = ceremonies.parinay.schedule[0];
  if (wedding && wedding.tithi /* date still matches the card */) {
    const date = ceremonies.parinay.date;
    return {
      iso: `${date}T${hastMelap.time}:00${TZ_OFFSET}`,
      label: hastMelap.title,
      when: {
        en: `${formatDateL(date).en}, ${formatMuhurat(hastMelap.time, "en")}`,
        gu: `${formatDateL(date).gu}, ${formatMuhurat(hastMelap.time, "gu")}`,
      },
    };
  }

  const first = views
    .filter((v) => v.startsAt)
    .sort((a, b) => Date.parse(a.startsAt!) - Date.parse(b.startsAt!))[0];
  if (!first) return null;
  const time = first.startsAt!.slice(11, 16);
  return {
    iso: first.startsAt!,
    label: first.title,
    when: {
      en: `${first.dateLabel.en}, ${formatMuhurat(time, "en")}`,
      gu: `${first.dateLabel.gu}, ${formatMuhurat(time, "gu")}`,
    },
  };
}

/** Printed pages a guest may see: the shared pages plus their own ceremonies. */
export function allowedCardPages(views: CeremonyView[]): number[] {
  const own = views.map((v) => v.cardPage).filter((p): p is number => typeof p === "number");
  return [...new Set([2, 3, ...own.sort((a, b) => a - b), 7])];
}

/** Pages that are served only to invited guests (they carry venues & family names). */
export const PRIVATE_CARD_PAGES = [4, 5, 6] as const;
