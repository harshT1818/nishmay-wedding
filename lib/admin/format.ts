/** Pure formatting helpers shared by admin server and client components. */

export type Tone = "ok" | "wait" | "danger" | "neutral" | "gold" | "primary" | "live" | "warn";

export type RsvpStatus = "attending" | "not_attending" | null | string;

export function rsvpMeta(status: RsvpStatus): { label: string; tone: Tone } {
  if (status === "attending") return { label: "Attending", tone: "ok" };
  if (status === "not_attending") return { label: "Declined", tone: "danger" };
  return { label: "Awaiting reply", tone: "wait" };
}

const IST = "Asia/Kolkata";

export function formatDateIST(iso: string, withTime = true) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : { year: "numeric" }),
    timeZone: IST,
  }).format(new Date(iso));
}

export function relativeTime(iso: string, now = Date.now()) {
  // Clamp to the past: a slightly-ahead server clock shouldn't say "in 2 minutes".
  const diff = Math.min(0, Math.round((new Date(iso).getTime() - now) / 1000));
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (abs < 60) return rtf.format(diff, "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  return formatDateIST(iso, false);
}

/** "2027-02-14" → "Sun, 14 Feb 2027" without timezone drift. */
export function formatEventDate(date: string | null, opts: { weekday?: boolean } = { weekday: true }) {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: opts.weekday ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "17:39:00" → "5:39 pm" */
export function formatClock(time: string | null) {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  const hour12 = ((h + 11) % 12) + 1;
  return `${hour12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
