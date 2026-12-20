import type { Invitation, WeddingEvent } from "@/types/invitation";

/**
 * DEVELOPMENT-ONLY sample invitations, mirroring the real `events` rows.
 * Reachable at /i/<key> under `next dev` only (see lib/invitations/resolveInvitation.ts).
 * Each one exercises a different guest journey.
 */

const events = {
  kankotri: {
    id: "kankotri",
    slug: "kankotri",
    name: "Kankotri Lekhan",
    location: "Mira Road, Mumbai",
    date: "Date TBD",
  },
  mehendi: {
    id: "mehendi",
    slug: "mehendi",
    name: "Mehendi",
    location: "Mira Road, Mumbai",
    date: "Date TBD",
  },
  rituals: {
    id: "pre-wedding-rituals",
    slug: "pre-wedding-rituals",
    name: "Ganpati • Grah Shanti • Haldi • Mameru",
    location: "Borivali West, Mumbai",
    isoDate: "2027-02-14",
    venue: "Mega Thrills Banquet",
    address:
      "Fime Tiles Compound, Shimpoli Rd, near Gokhale School, Vivekanand Nagar, Borivali West, Mumbai, Maharashtra 400092",
    mapsUrl: "https://maps.app.goo.gl/zGeXFfBqnGcUndLN7?g_st=ac",
  },
  sangeet: {
    id: "engagement-sangeet",
    slug: "engagement-sangeet",
    name: "Engagement • Sangeet",
    location: "Borivali West, Mumbai",
    isoDate: "2027-02-14",
    venue: "Madhuram Banquet",
    address:
      "Fime Tiles Compound, Shimpoli Rd, near Gokhale School, Vivekanand Nagar, Borivali West, Mumbai, Maharashtra 400092",
    mapsUrl: "https://maps.app.goo.gl/zGeXFfBqnGcUndLN7?g_st=ac",
  },
  marriage: {
    id: "marriage",
    slug: "marriage",
    name: "Marriage",
    location: "Airoli, Navi Mumbai",
    isoDate: "2027-02-15",
    venue: "Samaj Hall Bhavan",
    address:
      "Plot No. 24, Samaj Hall Bhavan, 4A, Sector 15 Rd, near MSEB Office, Pooja Housing Society, Sector 15, Airoli, Navi Mumbai, Maharashtra 400708",
    mapsUrl: "https://maps.app.goo.gl/sqgwq4WHHeJgixW98?g_st=ac",
  },
  mehendiDated: {
    id: "mehendi-dated",
    slug: "mehendi",
    name: "Mehendi",
    location: "Mira Road, Mumbai",
    isoDate: "2027-02-12",
    startTime: "16:00",
  },
} satisfies Record<string, WeddingEvent>;

const demo = (id: string, guestName: string, list: WeddingEvent[]): Invitation => ({
  id,
  guestName,
  events: list,
});

export const invitations: Record<string, Invitation> = {
  "demo-all": demo("demo-all", "Harsh & Family", [
    events.kankotri,
    events.mehendi,
    events.rituals,
    events.sangeet,
    events.marriage,
  ]),
  "demo-wedding-only": demo("demo-wedding-only", "Wedding Guest", [events.marriage]),
  "demo-sangeet-only": demo("demo-sangeet-only", "Sangeet Guest", [events.sangeet]),
  "demo-rituals-sangeet": demo("demo-rituals-sangeet", "Family Friend", [
    events.rituals,
    events.sangeet,
  ]),
  "demo-mehendi": demo("demo-mehendi", "Mehendi Guest", [events.mehendiDated]),
  "demo-undated": demo("demo-undated", "Close Family", [events.kankotri, events.mehendi]),
  "demo-none": demo("demo-none", "Well-wisher", []),
  // An open link: no name, no RSVP.
  "demo-open": { ...demo("demo-open", "", [events.sangeet, events.marriage]), isOpen: true },
  "demo-long-name": demo(
    "demo-long-name",
    "Shri Jagdishchandra Balkrishna Raval & Family",
    [events.marriage],
  ),
};

export function getInvitation(id: string): Invitation | null {
  return invitations[id] ?? null;
}
