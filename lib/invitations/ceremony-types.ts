import type { EventKind, EventTheme, L, Muhurat } from "@/content/kankotri";

/** Everything the page needs to render one ceremony. Client-safe. */
export type CeremonyView = {
  id: string;
  kind: EventKind;
  title: L;
  subtitle?: L;
  dateLabel: L;
  tithi?: L;
  timeLabel?: L;
  venue: { name: L; address?: L; mapsUrl?: string };
  schedule: Muhurat[];
  verse?: L;
  cardPage?: number;
  description?: string;
  dressCode?: string;
  instructions?: string;
  calendarUrl?: string;
  /** ISO timestamp with +05:30 offset, when both date and time are known. */
  startsAt?: string;
  theme: EventTheme;
};

export type CountdownTarget = { iso: string; label: L; when: L };
