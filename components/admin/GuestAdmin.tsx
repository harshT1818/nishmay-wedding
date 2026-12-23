"use client";

import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Link2Off,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Search,
  Send,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { useToast } from "@/components/admin/toast";
import {
  Badge,
  Button,
  ButtonLink,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Field,
  FilterChips,
  InlineAlert,
  PageHeader,
  Panel,
  inputClass,
  useCopy,
  useOrigin,
} from "@/components/admin/ui";
import { formatEventDate, rsvpMeta } from "@/lib/admin/format";

type WeddingEvent = {
  id: string;
  name: string;
  slug: string;
  date: string | null;
  location_name: string | null;
  sort_order: number;
  is_active: boolean;
};

type ManagedInvitation = {
  id: string;
  status: string;
  url: string | null;
  eventIds: string[];
  rsvpStatus: string | null;
};

type ManagedGuest = {
  id: string;
  /** The name on the invitation; for an open link, an admin-only label. */
  display_name: string;
  /** An open link: no name on it, anyone can be sent it, takes no replies. */
  is_open: boolean;
  is_active: boolean;
  created_at: string;
  invitation: ManagedInvitation | null;
};

export type GuestFilter = "all" | "attending" | "declined" | "waiting" | "open" | "inactive" | "no-link";

type GuestAdminProps = {
  guests: ManagedGuest[];
  events: WeddingEvent[];
  initialFilter?: GuestFilter;
  openCreate?: boolean;
};

type CreateKind = "named" | "open";

type DrawerState =
  | { mode: "create" }
  | { mode: "created"; guestIds: string[] }
  | { mode: "edit"; guestId: string }
  | null;

/* ------------------------------------------------------------------ */

function guestState(guest: ManagedGuest): Exclude<GuestFilter, "all"> {
  const inv = guest.invitation;
  if (!inv || !inv.url) return "no-link";
  if (inv.status !== "active") return "inactive";
  if (guest.is_open) return "open";
  if (inv.rsvpStatus === "attending") return "attending";
  if (inv.rsvpStatus === "not_attending") return "declined";
  return "waiting";
}

// Emoji from code points, not literal glyphs, so a re-save in the wrong
// encoding can't corrupt them. Single code points only: no variation
// selectors (U+FE0F), which WhatsApp mishandles. Same fix as Save the Date.
const YELLOW_HEART = String.fromCodePoint(0x1f49b); // 💛
const SPARKLES = String.fromCodePoint(0x2728); // ✨
const RING = String.fromCodePoint(0x1f48d); // 💍

function shareMessage(guest: ManagedGuest, origin: string) {
  // An open link's name is only our label, so it never goes in the message.
  const greeting = guest.is_open ? "Hi!" : `Hi ${guest.display_name}!`;
  // *bold* is WhatsApp formatting. No date here: each guest's link shows
  // only their own ceremonies, and the link preview carries their dates.
  // The link goes last so the preview card sits right under the message.
  const message =
    `${greeting} ${YELLOW_HEART}\n\n` +
    `With the blessings of our families, we warmly invite you to celebrate\n` +
    `*Nishita & Mayur* ${RING}\n\n` +
    `Your invitation ${SPARKLES}\n` +
    `${origin}${guest.invitation!.url!}\n\n` +
    `#NishMayKiShaadi`;
  return message;
}

function whatsappHref(guest: ManagedGuest, origin: string) {
  // api.whatsapp.com/send, never wa.me: the wa.me redirect garbles emoji
  // into "�" on the receiving end (see commit 81022cf).
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage(guest, origin))}`;
}

/*
 * On phones, send the card itself: the share sheet gets the cover image with
 * the message as its caption, so the guest sees the design even when WhatsApp
 * shows no link preview. Desktop browsers can't share files, so they keep the
 * plain api.whatsapp.com link.
 */
const SHARE_IMAGE = "/kankotri/share-card.jpg";
let shareFile: Promise<File | null> | null = null;
function loadShareFile() {
  shareFile ??= fetch(SHARE_IMAGE)
    .then((r) => (r.ok ? r.blob() : null))
    .then((b) => (b ? new File([b], "Nishita-weds-Mayur.jpg", { type: "image/jpeg" }) : null))
    .catch(() => null);
  return shareFile;
}

async function shareCard(event: React.MouseEvent<HTMLAnchorElement>, guest: ManagedGuest, origin: string) {
  // Touch devices only: desktop share sheets (Windows, macOS) rarely reach WhatsApp.
  if (typeof navigator.canShare !== "function" || !window.matchMedia("(pointer: coarse)").matches) return;
  // Decide synchronously; the image is fetched ahead of time on hover/touch.
  event.preventDefault();
  const href = event.currentTarget.href;
  const file = await loadShareFile();
  const data = file ? { files: [file], text: shareMessage(guest, origin) } : null;
  if (!data || !navigator.canShare(data)) {
    window.open(href, "_blank", "noopener,noreferrer");
    return;
  }
  try {
    await navigator.share(data);
  } catch (error) {
    // Cancelled by the user: nothing to do. Anything else: fall back to text.
    if ((error as Error)?.name !== "AbortError") window.open(href, "_blank", "noopener,noreferrer");
  }
}

async function readJson(response: Response) {
  return response.json().catch(() => ({}));
}

/* ------------------------------------------------------------------ */
/* Row menu                                                            */
/* ------------------------------------------------------------------ */

type MenuItem = { label: string; icon: React.ReactNode; onSelect: () => void; tone?: "danger" };

function RowMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const first = wrap.current?.querySelector<HTMLElement>('[role="menuitem"]');
    first?.focus();
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const nodes = Array.from(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const at = nodes.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      setOpen(false);
      button.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      nodes[(at + 1) % nodes.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nodes[(at - 1 + nodes.length) % nodes.length]?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={wrap} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className="grid h-11 w-11 place-items-center rounded-lg border border-adm-line bg-white text-adm-ink-2 transition hover:border-adm-primary hover:text-adm-primary lg:h-9 lg:w-9"
      >
        <MoreHorizontal size={16} aria-hidden />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="adm-in absolute right-0 top-11 z-30 w-56 overflow-hidden rounded-xl border border-adm-line bg-white py-1.5 shadow-[0_16px_40px_rgba(6,32,25,0.18)]"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={`flex min-h-10 w-full items-center gap-3 px-3.5 text-left text-sm outline-none hover:bg-adm-subtle focus:bg-adm-subtle ${
                item.tone === "danger" ? "text-adm-danger" : "text-adm-ink"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ceremony picker                                                     */
/* ------------------------------------------------------------------ */

function CeremonyPicker({
  events,
  value,
  onChange,
  error,
}: {
  events: WeddingEvent[];
  value: string[];
  onChange: (ids: string[]) => void;
  error?: string | null;
}) {
  const all = events.length > 0 && value.length === events.length;
  const groupId = useId();
  return (
    <fieldset aria-labelledby={`${groupId}-label`} aria-describedby={error ? `${groupId}-error` : undefined}>
      <div className="flex items-center justify-between gap-3">
        <p id={`${groupId}-label`} className="text-sm font-medium text-adm-ink-2">
          Invited to
        </p>
        <button
          type="button"
          onClick={() => onChange(all ? [] : events.map((e) => e.id))}
          className="-my-2 min-h-10 rounded-lg px-2.5 text-[13px] font-medium text-adm-primary hover:bg-adm-primary-soft"
        >
          {all ? "Clear all" : "Select all"}
        </button>
      </div>
      <div className="mt-2 grid gap-2">
        {events.map((event) => {
          const checked = value.includes(event.id);
          return (
            <label
              key={event.id}
              className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                checked ? "border-adm-primary bg-adm-primary-soft/60" : "border-adm-line hover:border-adm-primary/50"
              }`}
            >
              <input
                type="checkbox"
                className="h-[18px] w-[18px] shrink-0"
                checked={checked}
                onChange={() => onChange(checked ? value.filter((id) => id !== event.id) : [...value, event.id])}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-adm-ink">{event.name}</span>
                <span className="block text-[13px] text-adm-muted">
                  {[formatEventDate(event.date) ?? "Date to be set", event.location_name].filter(Boolean).join(" · ")}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p id={`${groupId}-error`} className="mt-2 text-[13px] text-adm-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* Names: one row per invitation, all for the same ceremonies           */
/* ------------------------------------------------------------------ */

function NameList({
  names,
  onChange,
  error,
}: {
  names: string[];
  onChange: (names: string[]) => void;
  error?: string | null;
}) {
  const listRef = useRef<HTMLOListElement | null>(null);
  const focusRow = (index: number) =>
    requestAnimationFrame(() => listRef.current?.querySelectorAll<HTMLInputElement>("input")[index]?.focus());

  const setAt = (index: number, value: string) => onChange(names.map((n, i) => (i === index ? value : n)));

  const addAfter = (index: number) => {
    onChange([...names.slice(0, index + 1), "", ...names.slice(index + 1)]);
    focusRow(index + 1);
  };

  const removeAt = (index: number) => {
    onChange(names.filter((_, i) => i !== index));
    focusRow(Math.max(0, index - 1));
  };

  // Pasting a list (one name per line, e.g. from a spreadsheet) fills one row per name.
  const onPaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const lines = e.clipboardData
      .getData("text")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    e.preventDefault();
    const merged = [...names.slice(0, index), ...(names[index].trim() ? [names[index]] : []), ...lines, ...names.slice(index + 1)];
    onChange(merged);
    focusRow(index + lines.length - (names[index].trim() ? 0 : 1));
  };

  return (
    <div>
      <p id="names-label" className="text-sm font-medium text-adm-ink-2">
        {names.length > 1 ? "Names on the invitations" : "Name on the invitation"}
      </p>
      <p id="names-hint" className="mt-0.5 text-[13px] leading-snug text-adm-faint">
        This is how the gate greets them, e.g. “Shah Family” or “Riya &amp; Karan”. Each name gets its own private link. Press Enter for
        the next name, or paste a list.
      </p>
      <ol ref={listRef} aria-labelledby="names-label" className="mt-2 space-y-2">
        {names.map((name, index) => (
          <li key={index} className="flex items-center gap-2">
            <span aria-hidden data-num className="w-5 shrink-0 text-right text-[13px] text-adm-faint">
              {index + 1}
            </span>
            <input
              id={index === 0 ? "displayName" : undefined}
              data-autofocus={index === 0 ? true : undefined}
              value={name}
              onChange={(e) => setAt(index, e.target.value)}
              onPaste={(e) => onPaste(index, e)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addAfter(index);
                } else if (e.key === "Backspace" && name === "" && names.length > 1) {
                  e.preventDefault();
                  removeAt(index);
                }
              }}
              aria-label={`Guest ${index + 1} name`}
              aria-invalid={!!error && !name.trim() && names.every((n) => !n.trim())}
              aria-describedby={error ? "names-error" : "names-hint"}
              autoComplete="off"
              className="block min-h-11 min-w-0 flex-1 rounded-xl px-3.5 py-2.5 transition-colors"
            />
            {names.length > 1 && (
              <button
                type="button"
                onClick={() => removeAt(index)}
                aria-label={`Remove guest ${index + 1}${name.trim() ? `, ${name.trim()}` : ""}`}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-adm-muted hover:bg-adm-subtle hover:text-adm-ink"
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => addAfter(names.length - 1)}
        className="mt-2 ml-7 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-adm-primary hover:bg-adm-primary-soft"
      >
        <Plus size={15} aria-hidden />
        Add another guest
      </button>
      {error && (
        <p id="names-error" className="mt-1.5 text-[13px] text-adm-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

const FILTER_LABELS: Record<GuestFilter, string> = {
  all: "All",
  attending: "Attending",
  declined: "Declined",
  waiting: "Awaiting reply",
  open: "Open links",
  inactive: "Link off",
  "no-link": "No link",
};

export default function GuestAdmin({ guests: initialGuests, events, initialFilter = "all", openCreate = false }: GuestAdminProps) {
  const notify = useToast();
  const copy = useCopy();
  const origin = useOrigin();
  const absoluteUrl = useCallback((relative: string) => `${origin || window.location.origin}${relative}`, [origin]);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const [guests, setGuests] = useState(initialGuests);
  const [filter, setFilter] = useState<GuestFilter>(initialFilter);
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [sort, setSort] = useState<"recent" | "name">("recent");

  const [drawer, setDrawer] = useState<DrawerState>(openCreate ? { mode: "create" } : null);
  const [confirmGuest, setConfirmGuest] = useState<ManagedGuest | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create form
  const [createKind, setCreateKind] = useState<CreateKind>("named");
  const [names, setNames] = useState<string[]>([""]);
  const [openLabel, setOpenLabel] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [formErrors, setFormErrors] = useState<{ name?: string; events?: string; form?: string }>({});
  const [creating, setCreating] = useState(false);

  // Edit form
  const [editEvents, setEditEvents] = useState<string[]>([]);
  const [editError, setEditError] = useState<string | null>(null);

  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  /* Keep ?status= in the address bar so a filtered view can be bookmarked or shared. */
  useEffect(() => {
    const url = new URL(window.location.href);
    if (filter === "all") url.searchParams.delete("status");
    else url.searchParams.set("status", filter);
    if (drawer?.mode !== "create") url.searchParams.delete("new");
    window.history.replaceState(window.history.state, "", url);
  }, [filter, drawer]);

  /* "/" jumps to search. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(target.tagName) && !target.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = useMemo(() => {
    const c: Record<GuestFilter, number> = { all: guests.length, attending: 0, declined: 0, waiting: 0, open: 0, inactive: 0, "no-link": 0 };
    for (const g of guests) c[guestState(g)] += 1;
    return c;
  }, [guests]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = guests.filter((g) => {
      if (filter !== "all" && guestState(g) !== filter) return false;
      if (eventFilter !== "all" && !g.invitation?.eventIds.includes(eventFilter)) return false;
      if (q && !g.display_name.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sort === "name") list.sort((a, b) => a.display_name.localeCompare(b.display_name));
    return list;
  }, [guests, filter, eventFilter, query, sort]);

  /* ---------------- actions ---------------- */

  function openCreateDrawer(kind: CreateKind = "named") {
    setCreateKind(kind);
    setNames([""]);
    setOpenLabel("");
    setSelectedEvents([]);
    setFormErrors({});
    setDrawer({ mode: "create" });
  }

  const filledNames = names.map((n) => n.trim()).filter(Boolean);

  async function createGuests(e?: React.FormEvent) {
    e?.preventDefault();
    const errors: typeof formErrors = {};
    if (createKind === "named" && filledNames.length === 0) errors.name = "Enter the name the invitation should greet.";
    if (selectedEvents.length === 0) errors.events = "Choose at least one ceremony.";
    setFormErrors(errors);
    if (errors.name) document.getElementById("displayName")?.focus();
    else if (errors.events) document.querySelector<HTMLInputElement>("#create-guest input[type=checkbox]")?.focus();
    if (errors.name || errors.events) return;

    setCreating(true);
    try {
      const response = await fetch("/api/admin/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          createKind === "open"
            ? { open: true, label: openLabel.trim() || null, eventIds: selectedEvents }
            : { names: filledNames, eventIds: selectedEvents },
        ),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error ?? "Unable to create the invitations.");

      const created: ManagedGuest[] = (
        data.created as { guest: Omit<ManagedGuest, "invitation">; invitation: { invitationId: string; url: string } }[]
      ).map(({ guest, invitation }) => ({
        ...guest,
        invitation: {
          id: invitation.invitationId,
          status: "active",
          url: invitation.url,
          eventIds: [...selectedEvents],
          rsvpStatus: null,
        },
      }));
      setGuests((current) => [...created, ...current]);
      setDrawer({ mode: "created", guestIds: created.map((g) => g.id) });
    } catch (err) {
      setFormErrors({ form: err instanceof Error ? err.message : "Unable to create the invitations." });
    } finally {
      setCreating(false);
    }
  }

  function openEditDrawer(guest: ManagedGuest) {
    if (!guest.invitation) return;
    setEditEvents(guest.invitation.eventIds.filter((id) => eventById.has(id)));
    setEditError(null);
    setDrawer({ mode: "edit", guestId: guest.id });
  }

  async function saveEvents(guest: ManagedGuest) {
    if (!guest.invitation) return;
    if (editEvents.length === 0) {
      setEditError("An invitation needs at least one ceremony.");
      return;
    }
    setBusyId(guest.id);
    try {
      const response = await fetch(`/api/admin/invitations/${guest.invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventIds: editEvents }),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error ?? "Unable to update events.");
      setGuests((current) =>
        current.map((item) =>
          item.id === guest.id && item.invitation ? { ...item, invitation: { ...item.invitation, eventIds: [...editEvents] } } : item,
        ),
      );
      setDrawer(null);
      notify({ tone: "success", title: "Ceremonies updated", body: guest.display_name });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Unable to update events.");
    } finally {
      setBusyId(null);
    }
  }

  async function setStatus(guest: ManagedGuest, next: "active" | "inactive") {
    if (!guest.invitation) return;
    setBusyId(guest.id);
    try {
      const response = await fetch(`/api/admin/invitations/${guest.invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error ?? "Unable to update invitation.");
      setGuests((current) =>
        current.map((item) => (item.id === guest.id && item.invitation ? { ...item, invitation: { ...item.invitation, status: next } } : item)),
      );
      notify({
        tone: "success",
        title: next === "active" ? "Invitation link switched on" : "Invitation link switched off",
        body: guest.display_name,
      });
    } catch (err) {
      notify({ tone: "error", title: "Couldn't update the invitation", body: err instanceof Error ? err.message : undefined });
    } finally {
      setBusyId(null);
      setConfirmGuest(null);
    }
  }

  const copyLink = useCallback(
    async (guest: ManagedGuest) => {
      if (!guest.invitation?.url) return;
      const ok = await copy(absoluteUrl(guest.invitation.url));
      notify(
        ok
          ? { tone: "success", title: "Invitation link copied", body: guest.display_name }
          : { tone: "error", title: "Couldn't copy the link", body: "Use Preview and copy it from the address bar." },
      );
    },
    [absoluteUrl, copy, notify],
  );

  function exportCsv() {
    const rows = [
      ["Name", "Type", "Ceremonies", "Reply", "Invitation link"],
      ...visible.map((g) => [
        g.display_name,
        g.is_open ? "Open link" : "Private",
        (g.invitation?.eventIds ?? []).map((id) => eventById.get(id)?.name).filter(Boolean).join("; "),
        g.invitation && !g.is_open ? rsvpMeta(g.invitation.rsvpStatus).label : "",
        guestState(g) === "no-link" ? "None" : guestState(g) === "inactive" ? "Off" : "On",
      ]),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `nishmay-guests-${filter}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /* ---------------- pieces ---------------- */

  const ceremonyChips = (guest: ManagedGuest) => {
    const ids = (guest.invitation?.eventIds ?? []).filter((id) => eventById.has(id));
    if (ids.length === 0) return <span className="text-[13px] text-adm-faint">No invitation yet</span>;
    if (events.length > 1 && ids.length === events.length) return <Badge tone="primary">All ceremonies</Badge>;
    return (
      <div className="flex flex-wrap gap-1.5">
        {events
          .filter((e) => ids.includes(e.id))
          .map((e) => (
            <span key={e.id} className="rounded-md bg-adm-canvas px-2 py-0.5 text-[12.5px] text-adm-ink-2">
              {e.name}
            </span>
          ))}
      </div>
    );
  };

  const statusBadge = (guest: ManagedGuest) => {
    const state = guestState(guest);
    if (state === "no-link") return <Badge tone="warn">No link</Badge>;
    if (state === "inactive") return <Badge tone="neutral">Link off</Badge>;
    if (state === "open") return <Badge tone="gold">Open link</Badge>;
    const meta = rsvpMeta(guest.invitation!.rsvpStatus);
    return (
      <Badge tone={meta.tone} dot>
        {meta.label}
      </Badge>
    );
  };

  const rowActions = (guest: ManagedGuest) => {
    const inv = guest.invitation;
    const shareable = !!inv?.url && inv.status === "active";
    const items: MenuItem[] = [];
    if (inv?.url) {
      items.push({
        label: "Preview invitation",
        icon: <ExternalLink size={15} aria-hidden />,
        onSelect: () => window.open(inv.url!, "_blank", "noopener,noreferrer"),
      });
    }
    if (inv) {
      items.push({ label: "Edit ceremonies", icon: <Pencil size={15} aria-hidden />, onSelect: () => openEditDrawer(guest) });
      items.push(
        inv.status === "active"
          ? { label: "Switch link off", icon: <Power size={15} aria-hidden />, tone: "danger", onSelect: () => setConfirmGuest(guest) }
          : { label: "Switch link on", icon: <Power size={15} aria-hidden />, onSelect: () => setStatus(guest, "active") },
      );
    }
    return (
      <div className="flex items-center justify-end gap-1.5">
        {shareable ? (
          <>
            <a
              href={whatsappHref(guest, origin)}
              target="_blank"
              rel="noopener noreferrer"
              onPointerEnter={() => void loadShareFile()}
              onTouchStart={() => void loadShareFile()}
              onClick={(e) => void shareCard(e, guest, origin)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#0f7d42] px-3 lg:min-h-9 text-[13px] font-medium text-white transition hover:bg-[#0b6535]"
              aria-label={guest.is_open ? `Send the open link “${guest.display_name}” on WhatsApp` : `Send ${guest.display_name}'s invitation on WhatsApp`}
            >
              <Send size={14} aria-hidden />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => copyLink(guest)}
              aria-label={guest.is_open ? `Copy the open link “${guest.display_name}”` : `Copy ${guest.display_name}'s invitation link`}
              title="Copy link"
              className="grid h-11 w-11 place-items-center rounded-lg border border-adm-line bg-white text-adm-ink-2 transition hover:border-adm-primary hover:text-adm-primary lg:h-9 lg:w-9"
            >
              <Copy size={15} aria-hidden />
            </button>
          </>
        ) : inv && inv.url ? (
          <Button size="sm" variant="success" loading={busyId === guest.id} onClick={() => setStatus(guest, "active")} icon={<Power size={14} aria-hidden />}>
            Switch on
          </Button>
        ) : null}
        {items.length > 0 && <RowMenu label={`More actions for ${guest.display_name}`} items={items} />}
      </div>
    );
  };

  const drawerGuest = drawer?.mode === "edit" ? guests.find((g) => g.id === drawer.guestId) ?? null : null;
  const createdGuests =
    drawer?.mode === "created" ? drawer.guestIds.flatMap((id) => guests.filter((g) => g.id === id)) : [];
  const createdOne = createdGuests.length === 1 ? createdGuests[0] : null;
  const ceremonyNames = (guest: ManagedGuest) =>
    (guest.invitation?.eventIds ?? []).map((id) => eventById.get(id)?.name).filter(Boolean).join(", ");

  /* ---------------- render ---------------- */

  return (
    <>
      <PageHeader
        title="Guests"
        description="Create invitations, share each guest's private link and keep track of replies."
        actions={
          <>
            <Button onClick={exportCsv} icon={<Download size={16} aria-hidden />} disabled={visible.length === 0}>
              Export
            </Button>
            <Button onClick={() => openCreateDrawer("open")} icon={<Globe size={16} aria-hidden />}>
              Open link
            </Button>
            <Button variant="primary" onClick={() => openCreateDrawer("named")} icon={<UserPlus size={16} aria-hidden />}>
              Add guests
            </Button>
          </>
        }
      />

      <Panel>
        {/* Toolbar */}
        <div className="space-y-4 border-b border-adm-line-soft px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative min-w-0 flex-1">
              <Search size={17} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-adm-faint" />
              <label htmlFor="guest-search" className="sr-only">
                Search guests
              </label>
              <input
                ref={searchRef}
                id="guest-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name"
                className="block min-h-11 w-full rounded-xl py-2.5 pl-10 pr-12"
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-adm-line px-1.5 text-xs text-adm-faint md:block">
                /
              </kbd>
            </div>
            <div className="flex gap-2">
              <label htmlFor="guest-event" className="sr-only">
                Filter by ceremony
              </label>
              <select
                id="guest-event"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                className="min-h-11 min-w-0 flex-1 rounded-xl px-3 md:w-52 md:flex-none"
              >
                <option value="all">All ceremonies</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <label htmlFor="guest-sort" className="sr-only">
                Sort guests
              </label>
              <select
                id="guest-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as "recent" | "name")}
                className="min-h-11 rounded-xl px-3"
              >
                <option value="recent">Newest first</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>
          </div>
          <div className="-mx-1 overflow-x-auto px-1 pb-0.5">
            <FilterChips
              label="Filter by reply"
              value={filter}
              onChange={setFilter}
              options={(Object.keys(FILTER_LABELS) as GuestFilter[])
                .filter((f) => f === "all" || counts[f] > 0 || f === filter)
                .map((f) => ({ value: f, label: FILTER_LABELS[f], count: counts[f] }))}
            />
          </div>
        </div>

        <p aria-live="polite" className="px-4 pt-3 text-[13px] text-adm-muted sm:px-6">
          Showing <span data-num className="font-semibold text-adm-ink">{visible.length}</span> of{" "}
          <span data-num>{guests.length}</span> invitations
        </p>

        {visible.length === 0 ? (
          guests.length === 0 ? (
            <EmptyState
              icon={<Users size={20} aria-hidden />}
              title="No guests yet"
              body="Add the first guests to create their private invitation links."
              action={
                <Button variant="primary" onClick={() => openCreateDrawer("named")} icon={<UserPlus size={16} aria-hidden />}>
                  Add guests
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<Search size={20} aria-hidden />}
              title="No guests match"
              body="Try another name, or clear the filters."
              action={
                <Button
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                    setEventFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          )
        ) : (
          <>
            {/* Column headings (wide screens) */}
            <div
              aria-hidden
              className="mt-3 hidden grid-cols-[minmax(0,1.6fr)_minmax(0,2fr)_140px_196px] gap-4 border-y border-adm-line-soft bg-adm-subtle px-6 py-2.5 text-[13px] font-medium text-adm-muted lg:grid"
            >
              <span>Guest</span>
              <span>Ceremonies</span>
              <span>Status</span>
              <span className="text-right">Share</span>
            </div>
            <ul className="mt-3 divide-y divide-adm-line-soft border-t border-adm-line-soft lg:mt-0 lg:border-t-0">
              {visible.map((guest) => (
                <li
                  key={guest.id}
                  className={`grid gap-x-4 gap-y-3 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,2fr)_140px_196px] lg:items-center ${
                    busyId === guest.id ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-adm-ink">{guest.display_name}</p>
                      {guest.is_open && <p className="truncate text-[13px] text-adm-muted">Anyone with the link · no name shown</p>}
                    </div>
                    <div className="lg:hidden">{statusBadge(guest)}</div>
                  </div>
                  <div className="min-w-0">{ceremonyChips(guest)}</div>
                  <div className="hidden lg:block">{statusBadge(guest)}</div>
                  <div className="lg:justify-self-end">{rowActions(guest)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      {/* ---------- Add guests / open link ---------- */}
      <Drawer
        open={drawer?.mode === "create"}
        onClose={() => setDrawer(null)}
        title={createKind === "open" ? "Create an open link" : filledNames.length > 1 ? `Add ${filledNames.length} guests` : "Add guests"}
        description={
          createKind === "open"
            ? "One invitation link anyone can be sent. It greets nobody by name and takes no replies."
            : "Each name gets its own private invitation link, all for the same ceremonies."
        }
        footer={
          <>
            <Button onClick={() => setDrawer(null)}>Cancel</Button>
            <Button type="submit" form="create-guest" variant="primary" loading={creating} icon={<Plus size={16} aria-hidden />}>
              {creating
                ? "Creating…"
                : createKind === "open"
                  ? "Create open link"
                  : filledNames.length > 1
                    ? `Create ${filledNames.length} invitations`
                    : "Create invitation"}
            </Button>
          </>
        }
      >
        <form id="create-guest" onSubmit={createGuests} noValidate className="space-y-6">
          {formErrors.form && <InlineAlert>{formErrors.form}</InlineAlert>}
          <div role="radiogroup" aria-label="Kind of invitation" className="grid grid-cols-2 gap-1 rounded-xl bg-adm-canvas p-1">
            {(
              [
                { value: "named", label: "Named guests", icon: <UserPlus size={15} aria-hidden /> },
                { value: "open", label: "Open link", icon: <Globe size={15} aria-hidden /> },
              ] as const
            ).map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={createKind === o.value}
                onClick={() => {
                  setCreateKind(o.value);
                  setFormErrors({});
                }}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg text-sm font-medium transition ${
                  createKind === o.value ? "bg-white text-adm-ink shadow-sm" : "text-adm-muted hover:text-adm-ink"
                }`}
              >
                {o.icon}
                {o.label}
              </button>
            ))}
          </div>
          {createKind === "named" ? (
            <NameList names={names} onChange={setNames} error={formErrors.name} />
          ) : (
            <Field label="Label" htmlFor="openLabel" optional hint="Only you see this, to tell your open links apart, e.g. “Office friends” or “Sangeet only”.">
              <input
                id="openLabel"
                data-autofocus
                value={openLabel}
                onChange={(e) => setOpenLabel(e.target.value)}
                aria-describedby="openLabel-hint"
                autoComplete="off"
                className={inputClass}
              />
            </Field>
          )}
          <CeremonyPicker events={events} value={selectedEvents} onChange={setSelectedEvents} error={formErrors.events} />
        </form>
      </Drawer>

      {/* ---------- Created: share straight away ---------- */}
      <Drawer
        open={drawer?.mode === "created" && createdGuests.length > 0}
        onClose={() => setDrawer(null)}
        title={createdGuests.length > 1 ? `${createdGuests.length} invitations ready` : "Invitation ready"}
        description={
          createdOne
            ? createdOne.is_open
              ? "Your open link is live. Send it to anyone."
              : `${createdOne.display_name}'s private link is live.`
            : createdGuests.length > 1
              ? `Each has its own private link, for ${createdGuests[0] ? ceremonyNames(createdGuests[0]) : "the same ceremonies"}.`
              : undefined
        }
        footer={
          <>
            <Button onClick={() => openCreateDrawer(createdOne?.is_open ? "open" : "named")} icon={<UserPlus size={16} aria-hidden />}>
              Add more
            </Button>
            <Button variant="primary" onClick={() => setDrawer(null)} data-autofocus>
              Done
            </Button>
          </>
        }
      >
        {createdOne?.invitation?.url ? (
          <div className="space-y-6">
            <div className="flex items-start gap-3 rounded-xl bg-adm-ok-soft px-4 py-3.5 text-adm-ok">
              <CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0" />
              <p className="text-sm">Invited to {ceremonyNames(createdOne)}.</p>
            </div>
            <Field
              label={createdOne.is_open ? "Open link" : "Private link"}
              htmlFor="created-link"
              hint={
                createdOne.is_open
                  ? "Anyone with this link can open the invitation. It shows no name and has no RSVP."
                  : "Anyone with this link can open the invitation and reply, so share it only with this guest."
              }
            >
              <div className="mt-1.5 flex gap-2">
                <input id="created-link" readOnly value={`${origin}${createdOne.invitation.url}`} onFocus={(e) => e.currentTarget.select()} className="block min-h-11 min-w-0 flex-1 rounded-xl px-3.5 text-[15px]" />
                <Button onClick={() => copyLink(createdOne)} icon={<Copy size={16} aria-hidden />}>
                  Copy
                </Button>
              </div>
            </Field>
            <div className="flex flex-wrap gap-2">
              <a
                href={whatsappHref(createdOne, origin)}
                target="_blank"
                rel="noopener noreferrer"
                onPointerEnter={() => void loadShareFile()}
                onTouchStart={() => void loadShareFile()}
                onClick={(e) => void shareCard(e, createdOne, origin)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0f7d42] px-4 text-sm font-medium text-white transition hover:bg-[#0b6535]"
              >
                <Send size={16} aria-hidden />
                Send on WhatsApp
              </a>
              <ButtonLink href={createdOne.invitation.url} external icon={<ExternalLink size={16} aria-hidden />}>
                Preview
              </ButtonLink>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-adm-line-soft rounded-xl border border-adm-line">
            {createdGuests.map((guest) => (
              <li key={guest.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <p className="min-w-0 truncate font-medium text-adm-ink">{guest.display_name}</p>
                {rowActions(guest)}
              </li>
            ))}
          </ul>
        )}
      </Drawer>

      {/* ---------- Edit ceremonies ---------- */}
      <Drawer
        open={drawer?.mode === "edit" && !!drawerGuest}
        onClose={() => setDrawer(null)}
        title="Edit ceremonies"
        description={drawerGuest?.display_name}
        footer={
          drawerGuest && (
            <>
              <Button onClick={() => setDrawer(null)}>Cancel</Button>
              <Button variant="primary" loading={busyId === drawerGuest.id} onClick={() => saveEvents(drawerGuest)} icon={<Check size={16} aria-hidden />}>
                Save ceremonies
              </Button>
            </>
          )
        }
      >
        {drawerGuest?.invitation && (
          <div className="space-y-6">
            <p className="text-sm leading-relaxed text-adm-muted">
              Their invitation shows only these ceremonies, with their dates, countdown and printed card pages. The link itself stays the same.
            </p>
            <CeremonyPicker events={events} value={editEvents} onChange={setEditEvents} error={editError} />
            {drawerGuest.invitation.status === "active" && (
              <div className="rounded-xl border border-adm-line p-4">
                <p className="text-sm font-medium text-adm-ink">Switch the link off</p>
                <p className="mt-1 text-[13px] text-adm-muted">The guest will see “not found” until you switch it back on. Their reply is kept.</p>
                <Button size="sm" variant="danger" className="mt-3" icon={<Link2Off size={14} aria-hidden />} onClick={() => setConfirmGuest(drawerGuest)}>
                  Switch link off
                </Button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!confirmGuest}
        title={`Switch off ${confirmGuest?.display_name ?? "this"}'s invitation?`}
        body="Their link will show “not found” until you switch it back on. Their reply and ceremonies are kept."
        confirmLabel="Switch link off"
        busy={!!confirmGuest && busyId === confirmGuest.id}
        onCancel={() => setConfirmGuest(null)}
        onConfirm={() => {
          if (!confirmGuest) return;
          setDrawer(null);
          void setStatus(confirmGuest, "inactive");
        }}
      />
    </>
  );
}
