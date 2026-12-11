import "server-only";

import { letter, type EventKind, type L, type Muhurat } from "@/content/kankotri";

/**
 * The three ceremonies printed on the Kankotri (pages 4–6).
 *
 * Server-only: a guest's page receives a ceremony's details only if they are
 * invited to it (see lib/invitations/ceremonies.ts for data precedence).
 */

export type CardCeremony = {
  kind: "mangalik" | "sangeet" | "parinay";
  title: L;
  subtitle: L;
  date: string; // YYYY-MM-DD (Asia/Kolkata)
  tithi: L;
  endTime: string;
  venue: { name: L; address: L };
  schedule: Muhurat[];
  verse?: L;
  cardPage: number;
};

/** Explicit slug → ceremony map for the events table. */
export const SLUG_KINDS: Record<string, EventKind> = {
  kankotri: "kankotri",
  mehendi: "mehendi",
  "pre-wedding-rituals": "mangalik",
  "engagement-sangeet": "sangeet",
  marriage: "parinay",
};

// Fallback for new slugs. Order matters: "pre-wedding-…" must not read as the wedding.
const KIND_PATTERNS: [EventKind, RegExp][] = [
  ["mangalik", /pre-?wedding|ritual|mangalik|ganesh|ganpati|grah|haldi|mameru|mandap|puja|pooja/i],
  ["sangeet", /sangeet|garba|raas|engagement|ring|sagai/i],
  ["mehendi", /mehendi|mehndi|henna/i],
  ["kankotri", /kankotri|lekhan/i],
  ["parinay", /parinay|marriage|wedding|lagna|lagan|vivah|hast\s?melap/i],
];

export function resolveEventKind(slug?: string | null, name?: string | null): EventKind {
  if (slug && SLUG_KINDS[slug]) return SLUG_KINDS[slug];
  for (const source of [slug, name]) {
    if (!source) continue;
    for (const [kind, pattern] of KIND_PATTERNS) {
      if (pattern.test(source)) return kind;
    }
  }
  return "other";
}

const borivaliAddress: L = {
  en: "Shimpoli Road, near Gokhale School, Borivali (West), Mumbai 400092",
  gu: "શિમ્પોલી રોડ, ગોખલે સ્કુલ પાસે, બોરીવલી (વેસ્ટ), મુંબઈ-૪૦૦૦૯૨",
};

export const ceremonies: Record<CardCeremony["kind"], CardCeremony> = {
  // (card p.4) માંગલિક પ્રસંગો — Sunday, Maha Sud Atham, 14-02-2027
  mangalik: {
    kind: "mangalik",
    title: { en: "Mangalik Prasang", gu: "માંગલિક પ્રસંગો" },
    subtitle: {
      en: "Ganesh Sthapana · Grah Shanti · Mameru · Haldi",
      gu: "ગણેશ સ્થાપના · ગ્રહશાંતિ · મામેરું · હલદી",
    },
    date: "2027-02-14",
    tithi: { en: "Maha Sud Atham", gu: "મહા સુદ આઠમ" },
    endTime: "14:30", // VERIFY: not printed; used only for the calendar entry
    venue: {
      // Printed as "મેગા ગ્રિલ્સ". The events table says "Mega Thrills Banquet" — VERIFY.
      name: { en: "Mega Grills", gu: "મેગા ગ્રિલ્સ" },
      address: borivaliAddress,
    },
    cardPage: 4,
    schedule: [
      {
        time: "08:51",
        title: { en: "Ganesh Sthapana", gu: "શ્રી ગણેશ સ્થાપના" },
        note: {
          en: "Lord Ganesh is invited first, so everything that follows begins without obstacles.", // VERIFY
          gu: "વિઘ્નહર્તા ગણેશજીનું પ્રથમ આહ્વાન, જેથી દરેક શુભ કાર્ય નિર્વિઘ્ને સંપન્ન થાય.", // VERIFY
        },
        icon: "ganesh-seated",
      },
      {
        time: "09:35",
        title: { en: "Mandap Muhurat", gu: "મંડપ મુહૂર્ત" },
        note: {
          en: "The wedding mandap is blessed at its auspicious moment.", // VERIFY
          gu: "શુભ મુહૂર્તે લગ્ન મંડપનું પૂજન.", // VERIFY
        },
        icon: "kalash-small",
      },
      {
        time: "10:37",
        title: { en: "Grah Shanti", gu: "ગ્રહશાંતિ" },
        note: {
          en: "A havan for the nine planets, seeking peace and blessings for the couple.", // VERIFY
          gu: "નવદંપતીના શુભ માટે નવગ્રહોની શાંતિ અર્થે હવન.", // VERIFY
        },
        icon: "havan",
      },
      {
        time: "11:45",
        title: { en: "Mameru", gu: "મામેરું" },
        note: {
          // The card lists the Raval family under Mameru; we don't restate the relationship.
          en: "The Raval family bring the mameru — gifts and blessings for the bride.", // VERIFY
          gu: "રાવલ પરિવાર તરફથી રૂડું મામેરું શોભાવશે.", // (card p.4, adapted)
        },
        icon: "namaste",
      },
      {
        time: "12:15",
        title: { en: "Haldi", gu: "હલદી" },
        note: {
          en: "Turmeric, laughter and a lot of yellow.", // VERIFY
          gu: "હળદર, હાસ્ય અને ઉમંગ.", // VERIFY
        },
        icon: "kalash",
      },
      {
        time: "12:30",
        title: { en: "Lunch", gu: "સ્વરુચિ ભોજન" },
        note: {
          en: "Lunch is served from 12:30 pm onwards.",
          gu: "બપોરે ૧૨.૩૦ કલાકે થી સ્વરુચિ ભોજન.",
        },
        icon: "bhojan",
      },
    ],
  },

  // (card p.5) સંગીત સંધ્યા અને રાસ ગરબા — Sunday, Maha Sud Atham, 14-02-2027
  sangeet: {
    kind: "sangeet",
    title: { en: "Sangeet Sandhya & Raas Garba", gu: "સંગીત સંધ્યા અને રાસ ગરબા" },
    subtitle: {
      en: "Ring Ceremony · Sangeet · Raas Garba",
      gu: "રીંગ સેરેમની · સંગીત સંધ્યા · રાસ ગરબા",
    },
    date: "2027-02-14",
    tithi: { en: "Maha Sud Atham", gu: "મહા સુદ આઠમ" },
    endTime: "23:00", // VERIFY: not printed; used only for the calendar entry
    venue: {
      name: { en: "Madhuram Banquets", gu: "મધુરમ બેન્કવેટ્સ" },
      address: borivaliAddress,
    },
    cardPage: 5,
    verse: {
      en: "Songs in the air and dancing feet — let's make this Sangeet evening the most memorable night.", // VERIFY translation
      gu: "ગીતોની ગુંજ અને પગલાનો થનગનાટ, ચાલો બનાવીએ આ સંગીત સંધ્યા ને સૌથી યાદગાર રાત",
    },
    schedule: [
      {
        time: "17:30",
        title: { en: "Ring Ceremony", gu: "રીંગ સેરેમની" },
        note: {
          en: "Nishita and Mayur exchange rings.", // VERIFY
          gu: "નિશિતા અને મયુરની વીંટી વિધિ.", // VERIFY
        },
        icon: "rings",
      },
      {
        time: "19:00",
        title: { en: "Sangeet Sandhya & Raas Garba", gu: "સંગીત સંધ્યા - રાસ ગરબા" },
        note: {
          en: "An evening of music, dance and garba.", // VERIFY
          gu: "ગીત, સંગીત અને ગરબાની રમઝટ.", // VERIFY
        },
        icon: "dhol-shehnai",
      },
      {
        time: "20:00",
        title: { en: "Dinner", gu: "સ્વરુચિ ભોજન" },
        note: {
          en: "Dinner is served from 8 pm onwards.",
          gu: "રાત્રે ૮.૦૦ કલાકે થી સ્વરુચિ ભોજન.",
        },
        icon: "bhojan",
      },
    ],
  },

  // (card p.6) મંગલ પરિણય — Monday, Maha Sud Nom, 15-02-2027
  parinay: {
    kind: "parinay",
    title: { en: "Mangal Parinay", gu: "મંગલ પરિણય" },
    subtitle: { en: "The wedding", gu: "શુભ લગ્ન" },
    date: "2027-02-15",
    tithi: { en: "Maha Sud Nom", gu: "મહા સુદ નોમ" },
    endTime: "23:00", // VERIFY: not printed; calendar entry ends after Kanya Vidai
    venue: {
      name: {
        en: "Shri Kutch Vagad Leva Patel Samaj Bhavan",
        gu: "શ્રી કચ્છ વાગડ લેવા પટેલ સમાજ ભવન",
      },
      address: {
        en: "Plot No. 24, Samaj Hall Bhavan, Sector 15, near MSEB Office, Airoli, Navi Mumbai 400708",
        gu: "પ્લોટ નં. ૨૪, સમાજ હોલ ભવન, સેક્ટર-૧૫, MSEB ઓફિસ પાસે, ઐરોલી, નવી મુંબઈ-૪૦૦૭૦૮",
      },
    },
    cardPage: 6,
    verse: letter.verse,
    schedule: [
      {
        time: "17:39",
        title: { en: "Hast Melap", gu: "હસ્ત મેળાપ" },
        note: {
          en: "At the auspicious muhurat, the couple's hands are joined.", // VERIFY
          gu: "શુભ મુહૂર્તે વર-કન્યાનો હસ્ત મેળાપ.", // VERIFY
        },
        icon: "hast-melap",
      },
      {
        time: "19:30",
        title: { en: "Dinner", gu: "ભોજન સમારંભ" },
        note: {
          en: "Dinner is served from 7:30 pm.",
          gu: "રાત્રે ૭.૩૦ કલાકે ભોજન સમારંભ.",
        },
        icon: "bhojan",
      },
      {
        time: "22:37",
        title: { en: "Kanya Vidai", gu: "કન્યા વિદાય" },
        note: {
          en: "Nishita's farewell as she leaves for her new home.", // VERIFY
          gu: "દીકરીની વિદાય.", // VERIFY
        },
        icon: "doli",
      },
    ],
  },
};
