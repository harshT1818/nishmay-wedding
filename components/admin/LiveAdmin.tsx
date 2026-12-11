"use client";

import { Megaphone, Pin, Radio, Send } from "lucide-react";
import { useMemo, useState } from "react";

import { useToast } from "@/components/admin/toast";
import { Badge, Button, EmptyState, Field, InlineAlert, Panel, inputClass, type Tone } from "@/components/admin/ui";
import { relativeTime } from "@/lib/admin/format";

type LiveStatus = "upcoming" | "live" | "completed" | "delayed";

type LiveEvent = {
  id: string;
  name: string;
  slug: string;
  liveStatus: LiveStatus;
  liveMessage: string | null;
};

type WeddingUpdate = {
  id: string;
  title: string;
  message: string | null;
  updateType: string;
  isPinned: boolean;
  publishedAt: string;
};

type LiveAdminProps = {
  initialEvents: LiveEvent[];
  initialUpdates: WeddingUpdate[];
};

const STATUS: Record<LiveStatus, { label: string; tone: Tone }> = {
  upcoming: { label: "Upcoming", tone: "neutral" },
  live: { label: "Live now", tone: "live" },
  delayed: { label: "Running late", tone: "warn" },
  completed: { label: "Finished", tone: "ok" },
};
const STATUS_ORDER: LiveStatus[] = ["upcoming", "live", "delayed", "completed"];

const UPDATE_TYPES: { value: string; label: string }[] = [
  { value: "announcement", label: "Announcement" },
  { value: "update", label: "General update" },
  { value: "schedule", label: "Schedule change" },
  { value: "food", label: "Food" },
  { value: "transport", label: "Transport" },
  { value: "highlight", label: "Highlight" },
];
const typeLabel = (value: string) => UPDATE_TYPES.find((t) => t.value === value)?.label ?? value;

async function readJson(response: Response) {
  return response.json().catch(() => ({}));
}

export default function LiveAdmin({ initialEvents, initialUpdates }: LiveAdminProps) {
  const notify = useToast();
  const [events, setEvents] = useState(initialEvents);
  const [updates, setUpdates] = useState(initialUpdates);

  const [selectedEventId, setSelectedEventId] = useState(
    initialEvents.find((e) => e.liveStatus === "live")?.id ?? initialEvents[0]?.id ?? "",
  );
  const [liveMessage, setLiveMessage] = useState(initialEvents.find((e) => e.id === selectedEventId)?.liveMessage ?? "");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [updateType, setUpdateType] = useState("announcement");
  const [isPinned, setIsPinned] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);

  const [savingStatus, setSavingStatus] = useState<LiveStatus | null>(null);
  const [savingMessage, setSavingMessage] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedEvent = useMemo(() => events.find((e) => e.id === selectedEventId) ?? null, [events, selectedEventId]);
  const messageChanged = (selectedEvent?.liveMessage ?? "") !== liveMessage.trim();

  function selectEvent(eventId: string) {
    setSelectedEventId(eventId);
    setLiveMessage(events.find((e) => e.id === eventId)?.liveMessage ?? "");
    setError(null);
  }

  async function patchEvent(status: LiveStatus) {
    if (!selectedEvent) return false;
    const response = await fetch(`/api/admin/live/events/${selectedEvent.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, liveMessage: liveMessage.trim() || null }),
    });
    const data = await readJson(response);
    if (!response.ok) throw new Error(data.error ?? "Unable to update live event.");
    setEvents((current) =>
      current.map((event) => {
        if (status === "live" && event.id !== selectedEvent.id && event.liveStatus === "live") {
          return { ...event, liveStatus: "upcoming" };
        }
        if (event.id === selectedEvent.id) {
          return { ...event, liveStatus: status, liveMessage: liveMessage.trim() || null };
        }
        return event;
      }),
    );
    return true;
  }

  async function updateEventStatus(status: LiveStatus) {
    if (!selectedEvent || status === selectedEvent.liveStatus) return;
    setSavingStatus(status);
    setError(null);
    try {
      await patchEvent(status);
      notify({ tone: "success", title: `${selectedEvent.name}: ${STATUS[status].label.toLowerCase()}` });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update live event.");
    } finally {
      setSavingStatus(null);
    }
  }

  async function saveLiveMessage() {
    if (!selectedEvent) return;
    setSavingMessage(true);
    setError(null);
    try {
      await patchEvent(selectedEvent.liveStatus);
      notify({ tone: "success", title: "Live message saved" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save live message.");
    } finally {
      setSavingMessage(false);
    }
  }

  async function publishUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError("Give the update a short headline.");
      return;
    }
    setPublishing(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/live/updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: selectedEventId || null,
          title: title.trim(),
          message: message.trim() || null,
          updateType,
          isPinned,
        }),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error ?? "Unable to publish update.");
      setUpdates((current) => [data.update, ...current]);
      setTitle("");
      setMessage("");
      setUpdateType("announcement");
      setIsPinned(false);
      notify({ tone: "success", title: "Update published", body: "Guests see it on the live page now." });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to publish update.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="space-y-5">
      {error && <InlineAlert onDismiss={() => setError(null)}>{error}</InlineAlert>}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Control room */}
        <Panel title="Happening now" description="Pick a ceremony and set what guests see at the top of the live page.">
          {events.length === 0 ? (
            <EmptyState icon={<Radio size={20} aria-hidden />} title="No active ceremonies" body="Turn a ceremony on from the Events page first." />
          ) : (
            <div className="space-y-6 px-5 pb-6 pt-5 sm:px-6">
              <fieldset>
                <legend className="text-sm font-medium text-adm-ink-2">Ceremony</legend>
                <div className="mt-2 grid gap-2">
                  {events.map((event) => {
                    const checked = event.id === selectedEventId;
                    const meta = STATUS[event.liveStatus] ?? STATUS.upcoming;
                    return (
                      <label
                        key={event.id}
                        className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2 transition ${
                          checked ? "border-adm-primary bg-adm-primary-soft/60" : "border-adm-line hover:border-adm-primary/50"
                        }`}
                      >
                        <input type="radio" name="live-event" className="h-4 w-4" checked={checked} onChange={() => selectEvent(event.id)} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-adm-ink">{event.name}</span>
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {selectedEvent && (
                <>
                  <fieldset>
                    <legend className="text-sm font-medium text-adm-ink-2">Status of {selectedEvent.name}</legend>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {STATUS_ORDER.map((status) => {
                        const active = selectedEvent.liveStatus === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            aria-pressed={active}
                            disabled={!!savingStatus}
                            onClick={() => updateEventStatus(status)}
                            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition ${
                              active
                                ? status === "live"
                                  ? "border-adm-danger bg-adm-danger text-white"
                                  : "border-adm-ink bg-adm-ink text-white"
                                : "border-adm-line bg-white text-adm-ink-2 hover:border-adm-primary hover:text-adm-primary"
                            }`}
                          >
                            {status === "live" && <span aria-hidden className={`h-2 w-2 rounded-full ${active ? "adm-pulse bg-white" : "bg-adm-danger"}`} />}
                            {savingStatus === status ? "Saving…" : STATUS[status].label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[13px] text-adm-faint">Only one ceremony can be live. Going live sets the others back to Upcoming.</p>
                  </fieldset>

                  <Field label="Live message" htmlFor="liveMessage" optional hint="A line under the status, e.g. “The baraat has arrived!”">
                    <textarea
                      id="liveMessage"
                      rows={3}
                      value={liveMessage}
                      onChange={(e) => setLiveMessage(e.target.value)}
                      aria-describedby="liveMessage-hint"
                      className={`${inputClass} resize-y leading-relaxed`}
                    />
                  </Field>
                  <div className="-mt-3 flex items-center justify-between gap-3">
                    <span className="text-[13px] text-adm-faint" data-num>
                      {liveMessage.length} characters
                    </span>
                    <Button onClick={saveLiveMessage} loading={savingMessage} disabled={!messageChanged}>
                      Save message
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </Panel>

        {/* Publish */}
        <Panel title="Post an update" description="Appears in the live feed for every guest.">
          <form onSubmit={publishUpdate} noValidate className="space-y-5 px-5 pb-6 pt-5 sm:px-6">
            <Field label="Headline" htmlFor="updateTitle" error={titleError}>
              <input
                id="updateTitle"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleError(null);
                }}
                aria-invalid={!!titleError}
                aria-describedby={titleError ? "updateTitle-error" : undefined}
                placeholder="Couple entry in 10 minutes"
                className={inputClass}
              />
            </Field>
            <Field label="Details" htmlFor="updateMessage" optional>
              <textarea
                id="updateMessage"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Please find your seats in the main hall."
                className={`${inputClass} resize-y leading-relaxed`}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Kind of update" htmlFor="updateType">
                <select id="updateType" value={updateType} onChange={(e) => setUpdateType(e.target.value)} className={inputClass}>
                  {UPDATE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 self-end rounded-xl border border-adm-line px-3.5 py-2.5">
                <input type="checkbox" className="h-[18px] w-[18px]" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} />
                <span className="text-sm text-adm-ink">
                  Pin to the top
                </span>
              </label>
            </div>
            {selectedEvent && <p className="text-[13px] text-adm-faint">Linked to {selectedEvent.name}.</p>}
            <Button type="submit" variant="primary" loading={publishing} icon={<Send size={16} aria-hidden />} className="w-full">
              {publishing ? "Publishing…" : "Publish update"}
            </Button>
          </form>
        </Panel>
      </div>

      {/* Feed */}
      <Panel title="Published updates" description={`${updates.length} in the live feed, newest first.`}>
        {updates.length === 0 ? (
          <EmptyState icon={<Megaphone size={20} aria-hidden />} title="Nothing posted yet" body="Your first update will show here and on the guests' live page." />
        ) : (
          <ol className="divide-y divide-adm-line-soft">
            {updates.map((update) => (
              <li key={update.id} className="flex gap-4 px-5 py-4 sm:px-6">
                <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-adm-primary-soft text-adm-primary">
                  {update.isPinned ? <Pin size={16} aria-hidden /> : <Megaphone size={16} aria-hidden />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-adm-ink">{update.title}</p>
                    <Badge tone="neutral">{typeLabel(update.updateType)}</Badge>
                    {update.isPinned && <Badge tone="gold">Pinned</Badge>}
                  </div>
                  {update.message && <p className="mt-1 text-sm leading-relaxed text-adm-muted">{update.message}</p>}
                </div>
                <time dateTime={update.publishedAt} suppressHydrationWarning className="shrink-0 text-[13px] text-adm-faint">
                  {relativeTime(update.publishedAt)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
