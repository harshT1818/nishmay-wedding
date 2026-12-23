import "server-only";

import { getInvitation } from "@/data/invitations";
import { getInvitationByToken } from "@/lib/invitations/getInvitationByToken";
import { guestDirections } from "@/lib/maps/directions";
import type { Invitation } from "@/types/invitation";

/**
 * Resolve an invitation from the token in the URL.
 *
 * The static demo invitations in data/invitations.ts are only reachable from
 * `next dev`. `process.env.NODE_ENV` is inlined at build time, so in a
 * production build this branch is dead code and demo tokens fall through to
 * the database lookup like any other unknown token (→ 404).
 */
export async function resolveInvitation(
  token: string,
): Promise<{ invitation: Invitation; isDemo: boolean } | null> {
  if (process.env.NODE_ENV === "development") {
    const demo = getInvitation(token);
    if (demo) return { invitation: await withGuestDirections(demo), isDemo: true };
  }
  const invitation = await getInvitationByToken(token);
  return invitation ? { invitation: await withGuestDirections(invitation), isDemo: false } : null;
}

/**
 * Replace each saved map link with directions from the guest's own location
 * (a shared route link would start from the family's home). A link whose
 * venue can't be read is dropped, and the card falls back to a directions
 * search for the venue's name and address.
 */
async function withGuestDirections(invitation: Invitation): Promise<Invitation> {
  const events = await Promise.all(
    invitation.events.map(async (event) => ({
      ...event,
      mapsUrl: await guestDirections(event.mapsUrl, null),
    })),
  );
  return { ...invitation, events };
}
