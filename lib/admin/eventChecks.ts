/**
 * Compares an events-table row with what the printed Kankotri says, using the
 * same rules as the guest page (lib/invitations/ceremonies.ts): a filled-in
 * value wins; a blank one falls back to the card where the card has it.
 *
 * Pure, so the dashboard (server) and the event editor (client) agree.
 */

import { formatEventDate } from "@/lib/admin/format";

export type CardHint = {
  page: number;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM, first muhurat
  startLabel: string; // e.g. "Ganesh Sthapana"
  venue: string;
  address: string;
};

export type EventFields = {
  name: string;
  date: string | null;
  start_time: string | null;
  venue_name: string | null;
  location_name: string | null;
  address?: string | null;
  maps_url: string | null;
};

export type EventIssue = {
  field: "date" | "start_time" | "venue_name" | "maps_url" | "address";
  level: "missing" | "differs" | "card";
  message: string;
};

export const normaliseVenue = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null);

export function eventIssues(event: EventFields, hint: CardHint | null): EventIssue[] {
  const issues: EventIssue[] = [];

  if (!event.date) {
    issues.push(
      hint
        ? { field: "date", level: "card", message: "Guests see the card's date." }
        : { field: "date", level: "missing", message: "Guests see “Date to be announced”." },
    );
  } else if (hint && event.date !== hint.date) {
    issues.push({ field: "date", level: "differs", message: `The card says ${formatEventDate(hint.date)}.` });
  }

  const start = hhmm(event.start_time);
  if (!start) {
    issues.push(
      hint
        ? { field: "start_time", level: "card", message: `Guests see the first muhurat, ${hint.startLabel}.` }
        : { field: "start_time", level: "missing", message: "Guests see “Time to be announced”." },
    );
  } else if (hint && start !== hint.startTime) {
    issues.push({ field: "start_time", level: "differs", message: `The card's first muhurat is ${hint.startLabel}.` });
  }

  if (!event.venue_name) {
    if (hint) issues.push({ field: "venue_name", level: "card", message: "Guests see the venue printed on the card." });
    else if (!event.location_name) issues.push({ field: "venue_name", level: "missing", message: "Guests see “Venue to be announced”." });
  } else if (hint && normaliseVenue(event.venue_name) !== normaliseVenue(hint.venue)) {
    issues.push({ field: "venue_name", level: "differs", message: `The card says “${hint.venue}”; guests see “${event.venue_name}”.` });
  }

  if (!event.maps_url && (event.venue_name || hint)) {
    issues.push({ field: "maps_url", level: "card", message: "Directions open a Google Maps search for the venue." });
  }

  return issues;
}

/** Short summary for lists: "missing date, start time" / "differs from card: venue". */
export function summariseIssues(issues: EventIssue[]) {
  const names: Record<EventIssue["field"], string> = {
    date: "date",
    start_time: "start time",
    venue_name: "venue",
    maps_url: "map link",
    address: "address",
  };
  const missing = issues.filter((i) => i.level === "missing").map((i) => names[i.field]);
  const differs = issues.filter((i) => i.level === "differs").map((i) => names[i.field]);
  return { missing, differs };
}
