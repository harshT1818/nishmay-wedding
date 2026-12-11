import { readFile } from "node:fs/promises";
import path from "node:path";

import { allowedCardPages, buildCeremonies, PRIVATE_CARD_PAGES } from "@/lib/invitations/ceremonies";
import { resolveInvitation } from "@/lib/invitations/resolveInvitation";

/**
 * Serves the printed pages that carry ceremony venues and family names
 * (4, 5, 6) — only to a guest whose invitation includes that ceremony.
 * The files live in /private, never in /public, so they have no public URL.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/invitations/[token]/card/[page]">,
) {
  const { token, page: pageParam } = await ctx.params;
  const page = Number(pageParam);

  const notFound = () =>
    new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });

  if (!(PRIVATE_CARD_PAGES as readonly number[]).includes(page)) return notFound();

  const resolved = await resolveInvitation(token);
  if (!resolved) return notFound();

  const allowed = allowedCardPages(buildCeremonies(resolved.invitation.events));
  if (!allowed.includes(page)) return notFound();

  const file = await readFile(path.join(process.cwd(), "private", "kankotri", `page-${page}.webp`));

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "image/webp",
      // Per-guest content: browsers may cache it, shared caches must not.
      "Cache-Control": "private, max-age=86400",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
    },
  });
}
