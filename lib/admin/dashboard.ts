import "server-only";

import { cardHintFor } from "@/lib/admin/cardHints";
import { eventIssues, summariseIssues } from "@/lib/admin/eventChecks";

/**
 * Turns raw rows into what the dashboard shows. Pure: no I/O, so it is easy
 * to reason about and to render with sample data.
 */

export type DashboardInput = {
  guests: { id: string; display_name: string; max_guests: number; is_active: boolean }[];
  invitations: { id: string; guest_id: string; status: string; created_at: string }[];
  rsvps: { invitation_id: string; status: string; submitted_at: string; updated_at: string | null }[];
  events: {
    id: string;
    name: string;
    slug: string;
    date: string | null;
    start_time: string | null;
    venue_name: string | null;
    location_name: string | null;
    maps_url: string | null;
    sort_order: number;
  }[];
  invitationEvents: { invitation_id: string; event_id: string }[];
  now?: number;
};

export type CeremonyStat = {
  id: string;
  name: string;
  date: string | null;
  invited: number;
  attending: number;
  declined: number;
  waiting: number;
  maxPeople: number;
};

export type AttentionItem = {
  key: string;
  tone: "wait" | "warn" | "neutral";
  title: string;
  detail: string;
  href: string;
};

export type DashboardData = {
  households: number;
  attending: number;
  declined: number;
  waiting: number;
  responseRate: number;
  maxPeopleAttending: number;
  seatsOffered: number;
  ceremonies: CeremonyStat[];
  attention: AttentionItem[];
  recent: { invitationId: string; guestName: string; status: string; at: string }[];
  daysToGo: number | null;
  firstEvent: { name: string; date: string } | null;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function buildDashboard(input: DashboardInput): DashboardData {
  const now = input.now ?? Date.now();
  const guestById = new Map(input.guests.map((g) => [g.id, g]));
  const rsvpByInvitation = new Map(input.rsvps.map((r) => [r.invitation_id, r]));

  const active = input.invitations.filter((i) => i.status === "active");
  const statusOf = (invitationId: string) => rsvpByInvitation.get(invitationId)?.status ?? null;
  const seatsOf = (guestId: string) => guestById.get(guestId)?.max_guests ?? 0;

  const attendingInv = active.filter((i) => statusOf(i.id) === "attending");
  const declinedInv = active.filter((i) => statusOf(i.id) === "not_attending");
  const waiting = active.length - attendingInv.length - declinedInv.length;

  const eventsByInvitation = new Map<string, Set<string>>();
  for (const rel of input.invitationEvents) {
    const set = eventsByInvitation.get(rel.invitation_id) ?? new Set<string>();
    set.add(rel.event_id);
    eventsByInvitation.set(rel.invitation_id, set);
  }

  const ceremonies: CeremonyStat[] = [...input.events]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((event) => {
      const invited = active.filter((i) => eventsByInvitation.get(i.id)?.has(event.id));
      const yes = invited.filter((i) => statusOf(i.id) === "attending");
      const no = invited.filter((i) => statusOf(i.id) === "not_attending");
      return {
        id: event.id,
        name: event.name,
        date: event.date,
        invited: invited.length,
        attending: yes.length,
        declined: no.length,
        waiting: invited.length - yes.length - no.length,
        maxPeople: yes.reduce((sum, i) => sum + seatsOf(i.guest_id), 0),
      };
    });

  // Latest invitation per guest decides whether a guest "has a link".
  const guestsWithInvite = new Set(input.invitations.map((i) => i.guest_id));
  const noLink = input.guests.filter((g) => g.is_active && !guestsWithInvite.has(g.id));
  const inactive = input.invitations.filter((i) => i.status !== "active");

  const attention: AttentionItem[] = [];
  if (waiting > 0) {
    attention.push({
      key: "waiting",
      tone: "wait",
      title: `${plural(waiting, "household")} yet to reply`,
      detail: "Send a gentle reminder on WhatsApp.",
      href: "/admin/guests?status=waiting",
    });
  }
  if (noLink.length > 0) {
    attention.push({
      key: "no-link",
      tone: "warn",
      title: `${plural(noLink.length, "guest")} without an invitation link`,
      detail: "They can't open or answer anything yet.",
      href: "/admin/guests?status=no-link",
    });
  }
  for (const event of input.events) {
    const { missing, differs } = summariseIssues(eventIssues(event, cardHintFor(event.slug, event.name)));
    if (missing.length > 0) {
      attention.push({
        key: `event-${event.id}`,
        tone: "neutral",
        title: `${event.name} needs a ${missing.join(", ")}`,
        detail: "Guests see “to be announced” until it's filled in.",
        href: `/admin/events#event-${event.id}`,
      });
    }
    if (differs.length > 0) {
      attention.push({
        key: `card-${event.id}`,
        tone: "warn",
        title: `${event.name}: ${differs.join(", ")} differs from the printed card`,
        detail: "Check which one is right before guests rely on it.",
        href: `/admin/events#event-${event.id}`,
      });
    }
  }
  if (inactive.length > 0) {
    attention.push({
      key: "inactive",
      tone: "neutral",
      title: `${plural(inactive.length, "invitation")} switched off`,
      detail: "Those links show “not found” to guests.",
      href: "/admin/guests?status=inactive",
    });
  }

  const invitationById = new Map(input.invitations.map((i) => [i.id, i]));
  const recent = [...input.rsvps]
    .sort((a, b) => +new Date(b.updated_at ?? b.submitted_at) - +new Date(a.updated_at ?? a.submitted_at))
    .slice(0, 6)
    .map((r) => {
      const invitation = invitationById.get(r.invitation_id);
      const guest = invitation ? guestById.get(invitation.guest_id) : undefined;
      return {
        invitationId: r.invitation_id,
        guestName: guest?.display_name ?? "Unknown guest",
        status: r.status,
        at: r.updated_at ?? r.submitted_at,
      };
    });

  const dated = input.events
    .filter((e) => e.date)
    .sort((a, b) => (a.date! < b.date! ? -1 : 1));
  const first = dated[0] ?? null;
  // Midnight IST of the first dated ceremony.
  const daysToGo = first
    ? Math.max(0, Math.ceil((Date.parse(`${first.date}T00:00:00+05:30`) - now) / 86_400_000))
    : null;

  return {
    households: active.length,
    attending: attendingInv.length,
    declined: declinedInv.length,
    waiting,
    responseRate: active.length ? Math.round(((attendingInv.length + declinedInv.length) / active.length) * 100) : 0,
    maxPeopleAttending: attendingInv.reduce((sum, i) => sum + seatsOf(i.guest_id), 0),
    seatsOffered: active.reduce((sum, i) => sum + seatsOf(i.guest_id), 0),
    ceremonies,
    attention,
    recent,
    daysToGo,
    firstEvent: first ? { name: first.name, date: first.date! } : null,
  };
}
