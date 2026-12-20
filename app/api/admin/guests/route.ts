import { NextRequest, NextResponse } from "next/server";

import { getAdminUser } from "@/lib/auth/getAdminUser";
import { createInvitation } from "@/lib/invitations/createInvitation";
import { OPEN_LINK_NOTE } from "@/lib/invitations/openLink";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Creates invitations, all for the same ceremonies:
 *  - { names: ["Riya & Karan", "Shah Family"], eventIds } → one private link per name
 *  - { open: true, label?: "Office friends", eventIds }   → one open link, no name on it
 */
type CreateGuestsBody = {
  names?: unknown;
  open?: boolean;
  label?: string | null;
  eventIds?: unknown;
};

const MAX_NAMES = 100;

export async function POST(request: NextRequest) {
  const admin = await getAdminUser();

  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as CreateGuestsBody;
    const open = body.open === true;

    const eventIds = Array.isArray(body.eventIds)
      ? [...new Set(body.eventIds.filter((id): id is string => typeof id === "string"))]
      : [];

    let names: string[];
    if (open) {
      const label = typeof body.label === "string" ? body.label.trim() : "";
      names = [label || "Open link"];
    } else {
      names = Array.isArray(body.names)
        ? body.names.filter((n): n is string => typeof n === "string").map((n) => n.trim()).filter(Boolean)
        : [];

      if (names.length === 0) {
        return NextResponse.json({ error: "Enter at least one guest name." }, { status: 400 });
      }
      if (names.length > MAX_NAMES) {
        return NextResponse.json({ error: `Add at most ${MAX_NAMES} guests at a time.` }, { status: 400 });
      }
    }

    if (eventIds.length === 0) {
      return NextResponse.json({ error: "Select at least one event." }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    const { data: validEvents, error: eventError } = await supabase
      .from("events")
      .select("id")
      .in("id", eventIds)
      .eq("is_active", true);

    if (eventError) {
      throw new Error(eventError.message);
    }

    if ((validEvents?.length ?? 0) !== eventIds.length) {
      return NextResponse.json({ error: "One or more selected events are invalid." }, { status: 400 });
    }

    const { data: guests, error: guestError } = await supabase
      .from("guests")
      .insert(
        names.map((name) => ({
          display_name: name,
          notes: open ? OPEN_LINK_NOTE : null,
          is_active: true,
        })),
      )
      .select("id, display_name, is_active, created_at");

    if (guestError) {
      throw new Error(guestError.message);
    }

    // INSERT … RETURNING gives rows back in the order the names were typed.
    const ordered = guests;

    const created: {
      guest: (typeof guests)[number] & { is_open: boolean };
      invitation: { guestId: string; invitationId: string; url: string };
    }[] = [];

    try {
      for (const guest of ordered) {
        const invitation = await createInvitation({ guestId: guest.id, eventIds });
        created.push({
          guest: { ...guest, is_open: open },
          invitation: {
            guestId: guest.id,
            invitationId: invitation.invitationId,
            url: `/i/${invitation.token}`,
          },
        });
      }
    } catch (invitationError) {
      // All or nothing: drop the guests (and any invitations already made).
      const ids = ordered.map((g) => g.id);
      await supabase.from("invitations").delete().in("guest_id", ids);
      await supabase.from("guests").delete().in("id", ids);
      throw invitationError;
    }

    return NextResponse.json({ created }, { status: 201 });
  } catch (error) {
    console.error("Create guests failed:", error);

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create guests." },
      { status: 500 },
    );
  }
}
