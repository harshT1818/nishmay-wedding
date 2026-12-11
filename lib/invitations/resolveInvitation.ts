import "server-only";

import { getInvitation } from "@/data/invitations";
import { getInvitationByToken } from "@/lib/invitations/getInvitationByToken";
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
    if (demo) return { invitation: demo, isDemo: true };
  }
  const invitation = await getInvitationByToken(token);
  return invitation ? { invitation, isDemo: false } : null;
}
