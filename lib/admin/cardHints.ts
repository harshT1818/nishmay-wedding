import "server-only";

import { ceremonies, resolveEventKind } from "@/content/ceremonies.server";
import { formatMuhurat } from "@/content/kankotri";
import type { CardHint } from "@/lib/admin/eventChecks";

/** What the printed card says about this event, if it is one of the card's three ceremonies. */
export function cardHintFor(slug: string | null, name: string | null): CardHint | null {
  const kind = resolveEventKind(slug, name);
  if (kind !== "mangalik" && kind !== "sangeet" && kind !== "parinay") return null;
  const card = ceremonies[kind];
  const first = card.schedule[0];
  return {
    page: card.cardPage,
    date: card.date,
    startTime: first.time,
    startLabel: `${formatMuhurat(first.time, "en")} (${first.title.en})`,
    venue: card.venue.name.en,
    address: card.venue.address.en,
  };
}
