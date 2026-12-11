import Link from "next/link";
import { ArrowRight, CalendarClock, Inbox, MailQuestion, Plus, Unlink, Users } from "lucide-react";

import { Badge, ButtonLink, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import type { AttentionItem, DashboardData } from "@/lib/admin/dashboard";
import { formatEventDate, relativeTime, rsvpMeta } from "@/lib/admin/format";

const ATTENTION_ICON: Record<string, React.ReactNode> = {
  waiting: <MailQuestion size={18} aria-hidden />,
  "no-link": <Unlink size={18} aria-hidden />,
  inactive: <Unlink size={18} aria-hidden />,
};

const ATTENTION_TONE: Record<AttentionItem["tone"], string> = {
  wait: "bg-adm-wait-soft text-adm-wait",
  warn: "bg-white text-adm-warn ring-1 ring-inset ring-[#f0c68f]",
  neutral: "bg-adm-canvas text-adm-muted",
};

function pct(part: number, whole: number) {
  return whole === 0 ? 0 : (part / whole) * 100;
}

function SplitBar({ yes, no, wait, label }: { yes: number; no: number; wait: number; label: string }) {
  const total = yes + no + wait;
  return (
    <div
      role="img"
      aria-label={`${label}: ${yes} attending, ${no} declined, ${wait} awaiting reply`}
      className="flex h-2.5 w-full overflow-hidden rounded-full bg-adm-wait-soft"
    >
      <span className="h-full bg-adm-ok" style={{ width: `${pct(yes, total)}%` }} />
      <span className="h-full bg-adm-sindoor" style={{ width: `${pct(no, total)}%` }} />
    </div>
  );
}

export default function Dashboard({ data }: { data: DashboardData }) {
  const responded = data.attending + data.declined;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={
          data.firstEvent && data.daysToGo !== null ? (
            <>
              <span className="font-semibold text-adm-ink" data-num>
                {data.daysToGo} days
              </span>{" "}
              until {data.firstEvent.name} on {formatEventDate(data.firstEvent.date)}.
            </>
          ) : (
            "Invitations, replies and what needs doing next."
          )
        }
        actions={
          <>
            <ButtonLink href="/admin/guests?status=waiting" icon={<MailQuestion size={16} aria-hidden />}>
              Chase replies
            </ButtonLink>
            <ButtonLink href="/admin/guests?new=1" variant="primary" icon={<Plus size={16} aria-hidden />}>
              Add guest
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] xl:items-start">
        {/* Replies at a glance */}
        <Panel title="Replies" description="Every active invitation, one household each.">
          <div className="px-5 pb-6 pt-5 sm:px-6">
            <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
              <p className="flex items-baseline gap-2">
                <span className="text-[3.25rem] font-semibold leading-none tracking-tight text-adm-ink" data-num>
                  {data.responseRate}%
                </span>
                <span className="text-sm text-adm-muted">replied</span>
              </p>
              <p className="pb-1 text-sm text-adm-muted">
                <span className="font-semibold text-adm-ink" data-num>
                  {responded}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-adm-ink" data-num>
                  {data.households}
                </span>{" "}
                households have answered
              </p>
            </div>

            <div className="mt-5">
              <SplitBar yes={data.attending} no={data.declined} wait={data.waiting} label="All replies" />
              <ul className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { label: "Attending", value: data.attending, dot: "bg-adm-ok", href: "/admin/guests?status=attending" },
                  { label: "Declined", value: data.declined, dot: "bg-adm-sindoor", href: "/admin/guests?status=declined" },
                  { label: "Awaiting", value: data.waiting, dot: "bg-adm-wait", href: "/admin/guests?status=waiting" },
                ].map((s) => (
                  <li key={s.label}>
                  <Link
                    href={s.href}
                    className="group block rounded-xl border border-adm-line-soft px-3 py-3 transition hover:border-adm-primary sm:px-4"
                  >
                    <span className="flex items-center gap-2 text-[13px] text-adm-muted">
                      <span aria-hidden className={`h-2 w-2 rounded-full ${s.dot}`} />
                      {s.label}
                    </span>
                    <span className="mt-1 block text-2xl font-semibold text-adm-ink" data-num>
                      {s.value}
                    </span>
                  </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 grid gap-3 border-t border-adm-line-soft pt-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-adm-primary-soft text-adm-primary">
                  <Users size={18} aria-hidden />
                </span>
                <div>
                  <p className="text-[13px] text-adm-muted">Attending, at most</p>
                  <p className="text-xl font-semibold text-adm-ink" data-num>
                    {data.maxPeopleAttending} people
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-adm-faint">If each attending household brings everyone invited</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-adm-canvas text-adm-muted">
                  <Inbox size={18} aria-hidden />
                </span>
                <div>
                  <p className="text-[13px] text-adm-muted">Places offered</p>
                  <p className="text-xl font-semibold text-adm-ink" data-num>
                    {data.seatsOffered} people
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-adm-faint">Across all active invitations</p>
                </div>
              </div>
            </div>
          </div>
        </Panel>

        {/* To-do */}
        <Panel
          title="Needs attention"
          description={data.attention.length ? `${data.attention.length} things to look at` : "You're all caught up."}
        >
          {data.attention.length === 0 ? (
            <EmptyState icon={<CalendarClock size={20} aria-hidden />} title="Nothing waiting on you" body="Every guest has a link and every ceremony has its details." />
          ) : (
            <ul className="divide-y divide-adm-line-soft">
              {data.attention.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-adm-subtle sm:px-6">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${ATTENTION_TONE[item.tone]}`}>
                      {ATTENTION_ICON[item.key] ?? <CalendarClock size={18} aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-adm-ink">{item.title}</span>
                      <span className="block text-[13px] text-adm-muted">{item.detail}</span>
                    </span>
                    <ArrowRight size={16} aria-hidden className="shrink-0 text-adm-faint transition group-hover:translate-x-0.5 group-hover:text-adm-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Per ceremony */}
      <Panel
        className="mt-5"
        title="By ceremony"
        description="For caterers and seating: households invited to each ceremony and how they've answered."
        actions={
          <ButtonLink href="/admin/events" size="sm">
            Edit ceremonies
          </ButtonLink>
        }
      >
        {data.ceremonies.length === 0 ? (
          <EmptyState title="No active ceremonies" body="Turn a ceremony on from the Events page to see it here." />
        ) : (
          <>
          {/* Phones: one card per ceremony instead of a squeezed table */}
          <ul className="divide-y divide-adm-line-soft border-t border-adm-line-soft sm:hidden">
            {data.ceremonies.map((c) => (
              <li key={c.id} className="px-5 py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 font-medium text-adm-ink">{c.name}</p>
                  <p className="shrink-0 text-sm font-semibold text-adm-ink" data-num>
                    up to {c.maxPeople}
                  </p>
                </div>
                <p className="text-[13px] text-adm-faint">{formatEventDate(c.date) ?? "Date to be set"}</p>
                <div className="mt-3">
                  <SplitBar yes={c.attending} no={c.declined} wait={c.waiting} label={c.name} />
                </div>
                <p className="mt-2 text-[13px] text-adm-muted" data-num>
                  {c.invited} invited · <span className="text-adm-ok">{c.attending} attending</span> ·{" "}
                  <span className="text-adm-sindoor">{c.declined} declined</span> · <span className="text-adm-wait">{c.waiting} awaiting</span>
                </p>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-[13px] text-adm-muted">
                  <th scope="col" className="px-6 py-3 font-medium">Ceremony</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Invited</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Attending</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Declined</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Awaiting</th>
                  <th scope="col" className="px-3 py-3 font-medium">Replies</th>
                  <th scope="col" className="px-6 py-3 text-right font-medium">Up to</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-adm-line-soft border-t border-adm-line-soft">
                {data.ceremonies.map((c) => (
                  <tr key={c.id} className="align-middle">
                    <th scope="row" className="px-6 py-3.5 text-left font-medium text-adm-ink">
                      {c.name}
                      <span className="block text-[13px] font-normal text-adm-faint">{formatEventDate(c.date) ?? "Date to be set"}</span>
                    </th>
                    <td className="px-3 py-3.5 text-right" data-num>{c.invited}</td>
                    <td className="px-3 py-3.5 text-right font-medium text-adm-ok" data-num>{c.attending}</td>
                    <td className="px-3 py-3.5 text-right text-adm-sindoor" data-num>{c.declined}</td>
                    <td className="px-3 py-3.5 text-right text-adm-wait" data-num>{c.waiting}</td>
                    <td className="w-[22%] px-3 py-3.5">
                      <SplitBar yes={c.attending} no={c.declined} wait={c.waiting} label={c.name} />
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-right font-semibold text-adm-ink" data-num>
                      {c.maxPeople} people
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Panel>

      {/* Latest replies */}
      <Panel
        className="mt-5"
        title="Latest replies"
        actions={
          <ButtonLink href="/admin/guests" size="sm" icon={<Users size={14} aria-hidden />}>
            All guests
          </ButtonLink>
        }
      >
        {data.recent.length === 0 ? (
          <EmptyState icon={<Inbox size={20} aria-hidden />} title="No replies yet" body="Replies appear here as soon as guests answer their invitation." />
        ) : (
          <ul className="divide-y divide-adm-line-soft">
            {data.recent.map((r) => {
              const meta = rsvpMeta(r.status);
              return (
                <li key={r.invitationId} className="flex items-center gap-3 px-5 py-3.5 sm:gap-4 sm:px-6">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-adm-canvas text-sm font-semibold text-adm-ink-2" aria-hidden>
                    {r.guestName.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-adm-ink">{r.guestName}</span>
                    <time dateTime={r.at} className="block text-[12.5px] text-adm-faint sm:hidden">
                      {relativeTime(r.at)}
                    </time>
                  </span>
                  <Badge tone={meta.tone} dot>
                    {meta.label}
                  </Badge>
                  <time dateTime={r.at} className="hidden w-28 shrink-0 text-right text-[13px] text-adm-faint sm:block">
                    {relativeTime(r.at)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
