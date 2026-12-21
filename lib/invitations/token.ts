import "server-only";

import { createHash, randomBytes } from "crypto";

export function hashInvitationToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

/**
 * 12 random bytes: a 16-character link token with 96 bits of entropy, far
 * beyond guessing, and short enough to look tidy in a WhatsApp message.
 * Links already sent (32 characters) keep working: lookup is by hash.
 */
export function generateInvitationToken(): string {
  return randomBytes(12).toString("base64url");
}