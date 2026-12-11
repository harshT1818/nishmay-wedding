export type WeddingEvent = {
  id: string;
  name: string;
  slug?: string;

  /** Raw values for building calendars/countdowns: YYYY-MM-DD and HH:mm (IST). */
  isoDate?: string;
  startTime?: string;

  date?: string;
  time?: string;

  location: string;

  venue?: string;
  address?: string;
  mapsUrl?: string;

  description?: string;
  dressCode?: string;
  instructions?: string;
};

export type Invitation = {
  id: string;
  guestName: string;
  events: WeddingEvent[];
};