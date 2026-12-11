import { readFile } from "node:fs/promises";
import path from "node:path";

import { allowedCardPages, buildCeremonies, PRIVATE_CARD_PAGES } from "@/lib/invitations/ceremonies";
import { resolveInvitation } from "@/lib/invitations/resolveInvitation";

/** Private Supabase Storage bucket holding page-4/5/6.webp (see scripts/upload-private-kankotri.mjs). */
const BUCKET = "kankotri-private";

/** Local /private copy when present (dev), otherwise the private storage bucket (production). */
async function loadPage(page: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const name = `page-${page}.webp`;
  try {
    return new Uint8Array(await readFile(path.join(process.cwd(), "private", "kankotri", name)));
  } catch {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) return null;
    const res = await fetch(`${url}/storage/v1/object/${BUCKET}/${name}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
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
