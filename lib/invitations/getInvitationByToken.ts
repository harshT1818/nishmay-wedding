import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isOpenLinkNote } from "@/lib/invitations/openLink";
import { hashInvitationToken } from "@/lib/invitations/token";
import type { Invitation, RSVPStatus, WeddingEvent } from "@/types/invitation";

function formatDate(date: string | null): string {
  if (!date) {
    return "Date TBD";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${date}T00:00:00+05:30`));
}

function formatTime(time: string | null): string {
  if (!time) {
    return "Time TBD";
  }

  const [hours, minutes] = time.split(":");

  const date = new Date();

  date.setHours(
    Number(hours),
    Number(minutes),
    0,
    0,
  );

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

type EventRow = {
  id: string;
  name: string;
  slug: string | null;
  date: string | null;
  start_time: string | null;
  location_name: string | null;
  venue_name: string | null;
  address: string | null;
  maps_url: string | null;
  description: string | null;
  dress_code: string | null;
  instructions: string | null;
  sort_order: number | null;
  is_active: boolean;
};

type InvitationRow = {
  id: string;
  status: string;
  expires_at: string | null;
  guest: { display_name: string; notes: string | null; is_active: boolean } | null;
  invitation_events: { event: EventRow | null }[];
  // One row per invitation; PostgREST gives an object or a list depending on the constraint.
  rsvps: { status: string } | { status: string }[] | null;
};

function toRSVPStatus(rsvps: InvitationRow["rsvps"]): RSVPStatus {
  const row = Array.isArray(rsvps) ? rsvps[0] : rsvps;
  return row?.status === "attending" || row?.status === "not_attending" ? row.status : null;
}

/**
 * Everything the invitation page needs, in a single database round trip:
 * the invitation, its guest, its permitted events and the guest's RSVP.
 */
export async function getInvitationByToken(
  token: string,
): Promise<Invitation | null> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from("invitations")
    .select(`
      id,
      status,
      expires_at,
      guest:guests ( display_name, notes, is_active ),
      invitation_events (
        event:events (
          id, name, slug, date, start_time, location_name, venue_name,
          address, maps_url, description, dress_code, instructions,
          sort_order, is_active
        )
      ),
      rsvps ( status )
    `)
    .eq("token_hash", hashInvitationToken(token))
    .maybeSingle<InvitationRow>();

  if (error) {
    console.error("Invitation query failed:", JSON.stringify(error, null, 2));
    return null;
  }

  if (!data) {
    console.log("Invitation not found for token.");
    return null;
  }

  const invitation = data;

  if (invitation.status !== "active") {
    console.log("Invitation is not active.");
    return null;
  }

  if (invitation.expires_at && new Date(invitation.expires_at).getTime() < Date.now()) {
    console.log("Invitation has expired.");
    return null;
  }

  const guest = invitation.guest;
  if (!guest || !guest.is_active) {
    console.log("Guest does not exist or is inactive.");
    return null;
  }

  // An open link's display_name is an admin-only label: never show it.
  const isOpen = isOpenLinkNote(guest.notes);
  const guestName = isOpen ? "" : guest.display_name;
  // An open link goes to many people, so it carries no RSVP.
  const rsvpStatus = isOpen ? null : toRSVPStatus(invitation.rsvps);

  const events = invitation.invitation_events
    .flatMap((ie) => (ie.event && ie.event.is_active ? [ie.event] : []))
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  // =========================================================
  // 6. Convert database rows → frontend model
  // =========================================================

  const weddingEvents: WeddingEvent[] =
    events.map((event) => ({
      id: event.id,

      name: event.name,

      slug: event.slug ?? undefined,

      isoDate: event.date ?? undefined,

      startTime: event.start_time
        ? String(event.start_time).slice(0, 5)
        : undefined,

      date: formatDate(event.date),

      time: formatTime(event.start_time),

      location:
        event.location_name ??
        "Venue TBD",

      venue:
        event.venue_name ??
        undefined,

      address:
        event.address ??
        undefined,

      mapsUrl:
        event.maps_url ??
        undefined,

      description:
        event.description ??
        undefined,

      dressCode:
        event.dress_code ??
        undefined,

      instructions:
        event.instructions ??
        undefined,
    }));

  return {
    id: invitation.id,
    guestName,
    isOpen,
    rsvpStatus,
    events: weddingEvents,
  };
}