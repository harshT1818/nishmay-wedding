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

export type RSVPStatus = "attending" | "not_attending" | null;

export type Invitation = {
  id: string;
  /** Empty for an open link, which greets nobody by name. */
  guestName: string;
  /** An open link anyone can be sent: no name on it and no RSVP. */
  isOpen?: boolean;
  /** The guest's saved reply; loaded with the invitation in one query. */
  rsvpStatus?: RSVPStatus;
  events: WeddingEvent[];
};