import { readFile } from "node:fs/promises";
import path from "node:path";

import { allowedCardPages, buildCeremonies, PRIVATE_CARD_PAGES } from "@/lib/invitations/ceremonies";
import { resolveInvitation } from "@/lib/invitations/resolveInvitation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/** Private Supabase Storage bucket holding page-4/5/6.webp (see scripts/upload-private-kankotri.mjs). */
const BUCKET = "kankotri-private";

/** Local /private copy when present (dev), otherwise the private storage bucket (production). */
async function loadPage(page: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const name = `page-${page}.webp`;
  try {
    return new Uint8Array(await readFile(path.join(process.cwd(), "private", "kankotri", name)));
  } catch {
    const { data, error } = await createServerSupabaseClient().storage.from(BUCKET).download(name);
    if (error || !data) return null;
    return new Uint8Array(await data.arrayBuffer());
  }
}

/**
 * Serves the printed pages that carry ceremony venues and family names
 * (4, 5, 6) - only to a guest whose invitation includes that ceremony.
 * The files are never in /public, so they have no public URL.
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

  const file = await loadPage(page);
  if (!file) return notFound();

  return new Response(file, {
    headers: {
      "Content-Type": "image/webp",
      // Per-guest content: browsers may cache it, shared caches must not.
      "Cache-Control": "private, max-age=86400",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
    },
  });
}
