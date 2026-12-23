import "server-only";

/*
 * Directions links for guests.
 *
 * A Google Maps link copied from a phone can carry the sharer's own starting
 * point: "Share" on a route gives maps.app.goo.gl/… which opens
 * /maps/dir/<sharer's lat,lng>/<venue>. Every guest would then be routed from
 * the family's home. So we never hand out a saved link as is: we read the venue
 * out of it and build a fresh directions link with a destination and no
 * origin, which Google Maps starts from wherever the guest is.
 */

const DIRECTIONS = "https://www.google.com/maps/dir/?api=1&destination=";

/** Directions to `destination` from the guest's current location. */
export function directionsTo(destination: string) {
  return DIRECTIONS + encodeURIComponent(destination);
}

const SHORT_LINK = /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i;
const LAT_LNG = /^-?\d{1,2}(\.\d+)?,\s*-?\d{1,3}(\.\d+)?$/;

const segment = (s: string) => decodeURIComponent(s.replace(/\+/g, " ")).trim();

/**
 * The destination named in a full Google Maps URL, or null if it can't be
 * read. Place names beat coordinates: Google shows them as the label.
 */
export function destinationOf(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (!/(^|\.)google\.[a-z.]+$/i.test(u.hostname) || !u.pathname.startsWith("/maps")) return null;

  // ?api=1 links: the destination or search query is already a parameter.
  const param = u.searchParams.get("destination") ?? u.searchParams.get("query") ?? u.searchParams.get("q");
  if (param) return param.trim() || null;

  const parts = u.pathname.split("/").filter(Boolean); // ["maps", "dir" | "place" | "search", ...]
  const kind = parts[1];
  const until = parts.findIndex((p) => p.startsWith("data=") || p.startsWith("@"));
  const named = parts.slice(2, until === -1 ? undefined : until).map(segment).filter(Boolean);

  // /maps/dir/<origin>/<stop>/<destination>: the last named stop.
  // /maps/place/<name> and /maps/search/<query>: the name.
  const last = named[named.length - 1];
  if ((kind === "place" || kind === "search") && last) return last;
  if (kind === "dir" && last) {
    // With one stop we can't tell an origin from a destination unless it's a name.
    if (named.length >= 2 || !LAT_LNG.test(last)) return last;
  }

  // Otherwise the pinned coordinates in the data blob: !3d<lat>!4d<lng>.
  const pin = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  return pin ? `${pin[1]},${pin[2]}` : null;
}

// One lookup per short link per server instance: the venue doesn't move.
const resolved = new Map<string, Promise<string | null>>();

async function expand(shortUrl: string): Promise<string | null> {
  try {
    const res = await fetch(shortUrl, { redirect: "manual", signal: AbortSignal.timeout(2500) });
    return res.headers.get("location");
  } catch {
    return null;
  }
}

function lookup(shortUrl: string) {
  let hit = resolved.get(shortUrl);
  if (!hit) {
    hit = expand(shortUrl).then((long) => (long ? destinationOf(long) : null));
    // Don't remember a failure: try again on the next request.
    hit.then((d) => d === null && resolved.delete(shortUrl));
    resolved.set(shortUrl, hit);
  }
  return hit;
}

/**
 * A directions link for a saved map link, or for `fallback` (the venue's name
 * and address) when the link is missing or its venue can't be read. Never
 * returns the saved link itself.
 */
export async function guestDirections(
  mapsUrl: string | null | undefined,
  fallback: string | null | undefined,
): Promise<string | undefined> {
  const saved = mapsUrl?.trim();
  if (saved) {
    const destination = SHORT_LINK.test(saved) ? await lookup(saved) : destinationOf(saved);
    if (destination) return directionsTo(destination);
  }
  const query = fallback?.trim();
  return query ? directionsTo(query) : undefined;
}
