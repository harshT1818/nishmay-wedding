"use client";

import {
  AlertTriangle,
  CalendarDays,
  Check,
  Clock3,
  ExternalLink,
  EyeOff,
  Info,
  MapPin,
  Pencil,
  ScrollText,
  Shirt,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { useToast } from "@/components/admin/toast";
import { Badge, Button, ConfirmDialog, Drawer, Field, InlineAlert, PageHeader, inputClass } from "@/components/admin/ui";
import { eventIssues, type CardHint, type EventIssue } from "@/lib/admin/eventChecks";
import { formatClock, formatEventDate } from "@/lib/admin/format";

type WeddingEvent = {
  id: string;
  name: string;
  slug: string;
  date: string | null;
  start_time: string | null;
  end_time: string | null;
  location_name: string | null;
  venue_name: string | null;
  address: string | null;
  maps_url: string | null;
  description: string | null;
  dress_code: string | null;
  instructions: string | null;
  is_active: boolean;
  sort_order: number;
};

type EventAdminProps = {
  events: WeddingEvent[];
  hints: Record<string, CardHint | null>;
};

type Errors = Partial<Record<"name" | "end_time" | "maps_url" | "form", string>>;

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : "");

function validate(draft: WeddingEvent): Errors {
  const errors: Errors = {};
  if (!draft.name.trim()) errors.name = "Give the ceremony a name.";
  if (draft.start_time && draft.end_time && hhmm(draft.end_time) <= hhmm(draft.start_time)) {
    errors.end_time = "End time should be after the start time.";
  }
  if (draft.maps_url && !/^https?:\/\//i.test(draft.maps_url.trim())) {
    errors.maps_url = "Paste the full link, starting with https://";
  }
  return errors;
}

/* ------------------------------------------------------------------ */

function DateTile({ date }: { date: string | null }) {
  if (!date) {
    return (
      <div className="grid h-[72px] w-[68px] shrink-0 place-items-center rounded-xl border border-dashed border-adm-line text-center text-[11px] leading-tight text-adm-faint">
        Date
        <br />
        not set
      </div>
    );
  }
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const month = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" }).format(dt);
  const weekday = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" }).format(dt);
  return (
    <div className="flex h-[72px] w-[68px] shrink-0 flex-col overflow-hidden rounded-xl border border-adm-line bg-white text-center">
      <span className="bg-adm-rail py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#f0cf86]">{month}</span>
      <span className="flex-1 pt-1 text-2xl font-semibold leading-none text-adm-ink" data-num>
        {d}
      </span>
      <span className="pb-1.5 text-[11px] text-adm-muted">{weekday}</span>
    </div>
  );
}

function IssueLine({ issue }: { issue: EventIssue }) {
  const styles = {
    missing: { cls: "text-adm-warn", icon: <AlertTriangle size={14} aria-hidden className="mt-0.5 shrink-0" /> },
    differs: { cls: "text-adm-sindoor", icon: <AlertTriangle size={14} aria-hidden className="mt-0.5 shrink-0" /> },
    card: { cls: "text-adm-muted", icon: <Info size={14} aria-hidden className="mt-0.5 shrink-0" /> },
  }[issue.level];
  return (
    <p className={`flex items-start gap-1.5 text-[13px] leading-snug ${styles.cls}`}>
      {styles.icon}
      {issue.message}
    </p>
  );
}

/** A field with what the printed card says beside it, and a one-tap fill. */
function CardNote({ children, onUse, useLabel }: { children: React.ReactNode; onUse?: () => void; useLabel?: string }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-adm-subtle px-3 py-2 text-[13px] text-adm-muted">
      <ScrollText size={14} aria-hidden className="shrink-0 text-adm-gold-ink" />
      <span className="min-w-0 flex-1">{children}</span>
      {onUse && (
        <button type="button" onClick={onUse} className="-my-1 min-h-10 rounded-md px-2.5 font-medium text-adm-primary hover:bg-adm-primary-soft">
          {useLabel ?? "Use this"}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export default function EventAdmin({ events: initialEvents, hints }: EventAdminProps) {
  const notify = useToast();
  const [events, setEvents] = useState(initialEvents);
  const [draft, setDraft] = useState<WeddingEvent | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const original = draft ? events.find((e) => e.id === draft.id) ?? null : null;
  const dirty = !!draft && !!original && JSON.stringify(draft) !== JSON.stringify(original);
  const hint = draft ? hints[draft.id] ?? null : null;

  /* Open the editor straight from a dashboard link (#event-<id>). */
  useEffect(() => {
    const id = window.location.hash.replace("#event-", "");
    const target = initialEvents.find((e) => e.id === id);
    if (target) {
      document.getElementById(`event-${id}`)?.scrollIntoView({ block: "center" });
    }
  }, [initialEvents]);

  const summary = useMemo(() => {
    let missing = 0;
    let differs = 0;
    for (const e of events) {
      if (!e.is_active) continue;
      const issues = eventIssues(e, hints[e.id] ?? null);
      if (issues.some((i) => i.level === "missing")) missing += 1;
      if (issues.some((i) => i.level === "differs")) differs += 1;
    }
    return { active: events.filter((e) => e.is_active).length, missing, differs };
  }, [events, hints]);

  function startEditing(event: WeddingEvent) {
    setDraft({ ...event });
    setErrors({});
  }

  function requestClose() {
    if (dirty) setConfirmDiscard(true);
    else setDraft(null);
  }

  function update<K extends keyof WeddingEvent>(key: K, value: WeddingEvent[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function saveEvent(e?: React.FormEvent) {
    e?.preventDefault();
    if (!draft) return;
    const found = validate(draft);
    setErrors(found);
    const firstInvalid = found.name ? "ev-name" : found.end_time ? "ev-end" : found.maps_url ? "ev-maps" : null;
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/admin/events/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          date: draft.date || null,
          startTime: draft.start_time || null,
          endTime: draft.end_time || null,
          locationName: draft.location_name || null,
          venueName: draft.venue_name || null,
          address: draft.address || null,
          mapsUrl: draft.maps_url?.trim() || null,
          description: draft.description || null,
          dressCode: draft.dress_code || null,
          instructions: draft.instructions || null,
          isActive: draft.is_active,
          sortOrder: draft.sort_order,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Unable to update event.");

      setEvents((current) => current.map((event) => (event.id === draft.id ? { ...draft, name: draft.name.trim() } : event)));
      notify({ tone: "success", title: "Ceremony saved", body: draft.name.trim() });
      setDraft(null);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Unable to save event." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Events"
        description="What guests see for each ceremony: when, where, and anything they should know."
        meta={
          <>
            <Badge tone="primary">{summary.active} shown to guests</Badge>
            {summary.missing > 0 && <Badge tone="warn">{summary.missing} missing details</Badge>}
            {summary.differs > 0 && <Badge tone="danger">{summary.differs} differ from the card</Badge>}
          </>
        }
      />

      {events.length === 0 ? (
        <div className="rounded-2xl border border-adm-line bg-white p-10 text-center text-sm text-adm-muted">No ceremonies yet.</div>
      ) : (
        <ol className="space-y-3">
          {events.map((event) => {
            const issues = eventIssues(event, hints[event.id] ?? null);
            const flagged = issues.filter((i) => i.level !== "card");
            const cardHint = hints[event.id];
            const time = event.start_time
              ? [formatClock(event.start_time), formatClock(event.end_time)].filter(Boolean).join(" – ")
              : cardHint
                ? `${formatClock(cardHint.startTime)} (from the card)`
                : "Time not set";
            const venue = event.venue_name ?? (cardHint ? `${cardHint.venue} (from the card)` : event.location_name ?? "Venue not set");
            return (
              <li
                key={event.id}
                id={`event-${event.id}`}
                className={`scroll-mt-24 rounded-2xl border bg-white shadow-[0_1px_2px_rgba(11,43,42,0.05)] ${
                  event.is_active ? "border-adm-line" : "border-dashed border-adm-line"
                }`}
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
                  <div className="flex min-w-0 flex-1 gap-4">
                    <DateTile date={event.date ?? cardHint?.date ?? null} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-adm-ink">{event.name}</h2>
                        {!event.is_active && (
                          <Badge tone="neutral">
                            <EyeOff size={12} aria-hidden /> Hidden from guests
                          </Badge>
                        )}
                        {cardHint && <Badge tone="gold">Card page {cardHint.page}</Badge>}
                      </div>
                      <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-sm text-adm-ink-2 sm:grid-cols-2">
                        <div className="flex items-start gap-2">
                          <dt className="sr-only">Time</dt>
                          <Clock3 size={15} aria-hidden className="mt-0.5 shrink-0 text-adm-faint" />
                          <dd>{time}</dd>
                        </div>
                        <div className="flex min-w-0 items-start gap-2">
                          <dt className="sr-only">Venue</dt>
                          <MapPin size={15} aria-hidden className="mt-0.5 shrink-0 text-adm-faint" />
                          <dd className="min-w-0">
                            {venue}
                            {event.maps_url && (
                              <a
                                href={event.maps_url}
                                target="_blank"
                                rel="noreferrer"
                                className="ml-2 inline-flex items-center gap-1 text-[13px] font-medium text-adm-primary hover:underline"
                              >
                                Map <ExternalLink size={12} aria-hidden />
                                <span className="sr-only">(opens Google Maps)</span>
                              </a>
                            )}
                          </dd>
                        </div>
                        {event.dress_code && (
                          <div className="flex items-start gap-2 sm:col-span-2">
                            <dt className="sr-only">Dress code</dt>
                            <Shirt size={15} aria-hidden className="mt-0.5 shrink-0 text-adm-faint" />
                            <dd>{event.dress_code}</dd>
                          </div>
                        )}
                      </dl>
                      {flagged.length > 0 && (
                        <div className="mt-3 space-y-1 border-t border-adm-line-soft pt-3">
                          {flagged.map((issue) => (
                            <IssueLine key={issue.field + issue.level} issue={issue} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <Button onClick={() => startEditing(event)} icon={<Pencil size={15} aria-hidden />} className="self-start" aria-label={`Edit ${event.name}`}>
                    Edit
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <Drawer
        open={!!draft}
        onClose={requestClose}
        title={original?.name ?? "Edit ceremony"}
        description={hint ? `Printed on page ${hint.page} of the card. Blank fields use the card's details.` : "Not on the printed card. Blank fields show as “to be announced”."}
        footer={
          <>
            {dirty && <span className="mr-auto text-[13px] text-adm-muted">Unsaved changes</span>}
            <Button onClick={requestClose}>Cancel</Button>
            <Button type="submit" form="event-form" variant="primary" loading={saving} disabled={!dirty} icon={<Check size={16} aria-hidden />}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      >
        {draft && (
          <form id="event-form" onSubmit={saveEvent} noValidate className="space-y-8">
            {errors.form && <InlineAlert onDismiss={() => setErrors((e) => ({ ...e, form: undefined }))}>{errors.form}</InlineAlert>}

            <fieldset className="space-y-5">
              <legend className="flex items-center gap-2 text-[15px] font-semibold text-adm-ink">
                <CalendarDays size={17} aria-hidden className="text-adm-primary" /> When
              </legend>
              <Field label="Ceremony name" htmlFor="ev-name" error={errors.name}>
                <input id="ev-name" data-autofocus value={draft.name} onChange={(e) => update("name", e.target.value)} aria-invalid={!!errors.name} className={inputClass} />
              </Field>
              <Field label="Date" htmlFor="ev-date">
                <input id="ev-date" type="date" value={draft.date ?? ""} onChange={(e) => update("date", e.target.value || null)} className={inputClass} />
                {hint && draft.date !== hint.date && (
                  <CardNote onUse={() => update("date", hint.date)} useLabel="Use card date">
                    Card: {formatEventDate(hint.date)}
                  </CardNote>
                )}
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Starts" htmlFor="ev-start" optional>
                  <input id="ev-start" type="time" value={hhmm(draft.start_time)} onChange={(e) => update("start_time", e.target.value || null)} className={inputClass} />
                </Field>
                <Field label="Ends" htmlFor="ev-end" optional error={errors.end_time} hint="Used for “Add to calendar”.">
                  <input
                    id="ev-end"
                    type="time"
                    value={hhmm(draft.end_time)}
                    onChange={(e) => update("end_time", e.target.value || null)}
                    aria-invalid={!!errors.end_time}
                    aria-describedby={errors.end_time ? "ev-end-error" : "ev-end-hint"}
                    className={inputClass}
                  />
                </Field>
              </div>
              {hint && hhmm(draft.start_time) !== hint.startTime && (
                <CardNote onUse={() => update("start_time", `${hint.startTime}:00`)} useLabel="Use card time">
                  First muhurat on the card: {hint.startLabel}
                </CardNote>
              )}
            </fieldset>

            <fieldset className="space-y-5 border-t border-adm-line-soft pt-3">
              <legend className="flex items-center gap-2 pr-3 text-[15px] font-semibold text-adm-ink">
                <MapPin size={17} aria-hidden className="text-adm-primary" /> Where
              </legend>
              <Field label="Venue name" htmlFor="ev-venue" optional={!!hint} hint={hint ? "Leave blank to show the venue printed on the card." : undefined}>
                <input id="ev-venue" value={draft.venue_name ?? ""} onChange={(e) => update("venue_name", e.target.value || null)} aria-describedby="ev-venue-hint" className={inputClass} />
                {hint && draft.venue_name && draft.venue_name.toLowerCase().replace(/[^a-z0-9]/g, "") !== hint.venue.toLowerCase().replace(/[^a-z0-9]/g, "") && (
                  <CardNote onUse={() => update("venue_name", hint.venue)} useLabel="Use card name">
                    Card says <span className="font-medium text-adm-ink">{hint.venue}</span>
                  </CardNote>
                )}
              </Field>
              <Field label="Area" htmlFor="ev-area" optional hint="A short locality, e.g. “Borivali West”.">
                <input id="ev-area" value={draft.location_name ?? ""} onChange={(e) => update("location_name", e.target.value || null)} aria-describedby="ev-area-hint" className={inputClass} />
              </Field>
              <Field label="Full address" htmlFor="ev-address" optional>
                <textarea id="ev-address" rows={3} value={draft.address ?? ""} onChange={(e) => update("address", e.target.value || null)} className={`${inputClass} resize-y leading-relaxed`} />
              </Field>
              <Field
                label="Google Maps link"
                htmlFor="ev-maps"
                optional
                error={errors.maps_url}
                hint="In Google Maps: Share → Copy link. Without it, Directions searches for the venue name."
              >
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="ev-maps"
                    type="url"
                    inputMode="url"
                    value={draft.maps_url ?? ""}
                    onChange={(e) => update("maps_url", e.target.value || null)}
                    aria-invalid={!!errors.maps_url}
                    aria-describedby={errors.maps_url ? "ev-maps-error" : "ev-maps-hint"}
                    placeholder="https://maps.app.goo.gl/…"
                    className="block min-h-11 min-w-0 flex-1 rounded-xl px-3.5 py-2.5"
                  />
                  {draft.maps_url && /^https?:\/\//i.test(draft.maps_url) && (
                    <a
                      href={draft.maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-adm-line px-3.5 text-sm font-medium text-adm-ink-2 hover:border-adm-primary hover:text-adm-primary"
                    >
                      Test <ExternalLink size={14} aria-hidden />
                    </a>
                  )}
                </div>
              </Field>
            </fieldset>

            <fieldset className="space-y-5 border-t border-adm-line-soft pt-3">
              <legend className="flex items-center gap-2 pr-3 text-[15px] font-semibold text-adm-ink">
                <Info size={17} aria-hidden className="text-adm-primary" /> For guests
              </legend>
              <Field label="Description" htmlFor="ev-desc" optional hint={hint ? "Shown only if the card has no timeline for this ceremony." : undefined}>
                <textarea id="ev-desc" rows={3} value={draft.description ?? ""} onChange={(e) => update("description", e.target.value || null)} className={`${inputClass} resize-y leading-relaxed`} />
              </Field>
              <Field label="Dress code" htmlFor="ev-dress" optional>
                <input id="ev-dress" value={draft.dress_code ?? ""} onChange={(e) => update("dress_code", e.target.value || null)} placeholder="e.g. Traditional, pastel shades" className={inputClass} />
              </Field>
              <Field label="Note for guests" htmlFor="ev-notes" optional hint="Parking, timings, what to bring.">
                <textarea id="ev-notes" rows={3} value={draft.instructions ?? ""} onChange={(e) => update("instructions", e.target.value || null)} aria-describedby="ev-notes-hint" className={`${inputClass} resize-y leading-relaxed`} />
              </Field>
            </fieldset>

            <fieldset className="border-t border-adm-line-soft pt-7">
              <legend className="sr-only">Visibility</legend>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-adm-line p-4">
                <input type="checkbox" className="mt-0.5 h-[18px] w-[18px]" checked={draft.is_active} onChange={(e) => update("is_active", e.target.checked)} />
                <span>
                  <span className="block text-sm font-medium text-adm-ink">Show this ceremony to invited guests</span>
                  <span className="mt-0.5 block text-[13px] text-adm-muted">
                    Switched off, it disappears from every invitation and can&apos;t be picked for new guests.
                  </span>
                </span>
              </label>
            </fieldset>
          </form>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirmDiscard}
        title="Discard your changes?"
        body="Your edits to this ceremony haven't been saved."
        confirmLabel="Discard"
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          setDraft(null);
        }}
      />
    </>
  );
}
