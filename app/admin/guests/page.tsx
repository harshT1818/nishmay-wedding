import { redirect } from "next/navigation";

import GuestAdmin, { type GuestFilter } from "@/components/admin/GuestAdmin";

import { getAdminUser } from "@/lib/auth/getAdminUser";
import { decryptInvitationToken } from "@/lib/invitations/encryption";
import { isOpenLinkNote } from "@/lib/invitations/openLink";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const FILTERS: GuestFilter[] = ["all", "attending", "declined", "waiting", "open", "inactive", "no-link"];

export default async function GuestsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; new?: string }>;
}) {
  const admin = await getAdminUser();

  if (!admin) {
    redirect("/login");
  }

  const supabase = createServerSupabaseClient();

  const { data: guests, error: guestsError } =
    await supabase
      .from("guests")
      .select(`
        id,
        display_name,
        notes,
        is_active,
        created_at
      `)
      .order("created_at", {
        ascending: false,
      });

  if (guestsError) {
    throw new Error(guestsError.message);
  }

  const { data: events, error: eventsError } =
    await supabase
      .from("events")
      .select(`
        id,
        name,
        slug,
        date,
        location_name,
        sort_order,
        is_active
      `)
      .eq("is_active", true)
      .order("sort_order", {
        ascending: true,
      });

  if (eventsError) {
    throw new Error(eventsError.message);
  }

  const {
    data: invitations,
    error: invitationsError,
  } = await supabase
    .from("invitations")
    .select(`
      id,
      guest_id,
      token_encrypted,
      status,
      created_at
    `)
    .order("created_at", {
      ascending: false,
    });

  if (invitationsError) {
    throw new Error(invitationsError.message);
  }

  const {
    data: invitationEvents,
    error: invitationEventsError,
  } = await supabase
    .from("invitation_events")
    .select(`
      invitation_id,
      event_id
    `);

  if (invitationEventsError) {
    throw new Error(invitationEventsError.message);
  }

  const { data: rsvps, error: rsvpError } =
    await supabase
      .from("rsvps")
      .select(`
        invitation_id,
        status
      `);

  if (rsvpError) {
    throw new Error(rsvpError.message);
  }

  // Latest invitation per guest.
  const invitationByGuest = new Map<
    string,
    (typeof invitations)[number]
  >();

  for (const invitation of invitations ?? []) {
    if (!invitationByGuest.has(invitation.guest_id)) {
      invitationByGuest.set(
        invitation.guest_id,
        invitation,
      );
    }
  }

  const eventIdsByInvitation = new Map<
    string,
    string[]
  >();

  for (const relation of invitationEvents ?? []) {
    const current =
      eventIdsByInvitation.get(
        relation.invitation_id,
      ) ?? [];

    current.push(relation.event_id);

    eventIdsByInvitation.set(
      relation.invitation_id,
      current,
    );
  }

  const rsvpByInvitation = new Map<
    string,
    string
  >();

  for (const rsvp of rsvps ?? []) {
    rsvpByInvitation.set(
      rsvp.invitation_id,
      rsvp.status,
    );
  }

  const managedGuests = (guests ?? []).map(
    ({ notes, ...rest }) => {
      const guest = { ...rest, is_open: isOpenLinkNote(notes) };
      const invitation =
        invitationByGuest.get(guest.id);

      if (!invitation) {
        return {
          ...guest,
          invitation: null,
        };
      }

      let invitationUrl: string | null = null;

      if (invitation.token_encrypted) {
        try {
          const token =
            decryptInvitationToken(
              invitation.token_encrypted,
            );

          invitationUrl = `/i/${token}`;
        } catch (error) {
          console.error(
            "Failed to decrypt invitation token:",
            invitation.id,
            error,
          );
        }
      }

      return {
        ...guest,

        invitation: {
          id: invitation.id,
          status: invitation.status,
          url: invitationUrl,

          eventIds:
            eventIdsByInvitation.get(
              invitation.id,
            ) ?? [],

          rsvpStatus:
            rsvpByInvitation.get(
              invitation.id,
            ) ?? null,
        },
      };
    },
  );

  const params = await searchParams;
  const initialFilter = FILTERS.includes(params.status as GuestFilter)
    ? (params.status as GuestFilter)
    : "all";

  return (
    <GuestAdmin
      guests={managedGuests}
      events={events ?? []}
      initialFilter={initialFilter}
      openCreate={params.new === "1"}
    />
  );
}
