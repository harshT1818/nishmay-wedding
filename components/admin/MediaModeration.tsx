"use client";

import { Check, EyeOff, ImageIcon, Loader2, RotateCcw, Star, StarOff, X } from "lucide-react";
import { useMemo, useState } from "react";

import { useToast } from "@/components/admin/toast";
import { Badge, EmptyState, FilterChips, Panel } from "@/components/admin/ui";
import { relativeTime } from "@/lib/admin/format";

type ModerationStatus = "pending" | "approved" | "hidden" | "rejected";
type Action = "approve" | "feature" | "reject" | "hide";

type ModerationMedia = {
  id: string;
  mediaType: "photo" | "video" | "reel";
  mediaUrl: string;
  guestName: string | null;
  caption: string | null;
  status: ModerationStatus;
  isFeatured: boolean;
  createdAt: string;
};

const FILTERS: { value: ModerationStatus; label: string }[] = [
  { value: "pending", label: "To review" },
  { value: "approved", label: "On the wall" },
  { value: "hidden", label: "Hidden" },
  { value: "rejected", label: "Rejected" },
];

const DONE: Record<Action, string> = {
  approve: "Approved for the wall",
  feature: "Featured on the wall",
  hide: "Hidden from the wall",
  reject: "Rejected",
};

function ActionButton({
  onClick,
  icon,
  children,
  tone = "neutral",
  wide = false,
}: {
  onClick: () => void;
  wide?: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
  tone?: "primary" | "neutral" | "danger" | "gold";
}) {
  const styles = {
    primary: "bg-adm-primary text-white hover:bg-adm-primary-deep border-transparent",
    neutral: "bg-white text-adm-ink-2 border-adm-line hover:border-adm-primary hover:text-adm-primary",
    danger: "bg-white text-adm-danger border-[#f1c4c0] hover:bg-adm-danger-soft",
    gold: "bg-white text-adm-gold-ink border-adm-gold hover:bg-[#fbf4e4]",
  }[tone];
  return (
    <button type="button" onClick={onClick} className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[13px] font-medium transition ${wide ? "basis-full" : ""} ${styles}`}>
      {icon}
      {children}
    </button>
  );
}

export default function MediaModeration({ initialMedia }: { initialMedia: ModerationMedia[] }) {
  const notify = useToast();
  const [media, setMedia] = useState(initialMedia);
  const [filter, setFilter] = useState<ModerationStatus>(initialMedia.some((m) => m.status === "pending") ? "pending" : "approved");
  const [savingId, setSavingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<ModerationStatus, number> = { pending: 0, approved: 0, hidden: 0, rejected: 0 };
    for (const m of media) c[m.status] += 1;
    return c;
  }, [media]);

  const visible = useMemo(() => media.filter((m) => m.status === filter), [media, filter]);

  async function moderate(item: ModerationMedia, action: Action) {
    setSavingId(item.id);
    try {
      const response = await fetch(`/api/admin/live/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const isJson = response.headers.get("content-type")?.includes("application/json");
      if (!isJson) {
        console.error("Moderation API returned non-JSON:", response.status, (await response.text()).slice(0, 500));
        throw new Error(`The server couldn't save this (${response.status}).`);
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to moderate media.");
      setMedia((current) =>
        current.map((m) => (m.id === item.id ? { ...m, status: data.media.status, isFeatured: data.media.is_featured } : m)),
      );
      notify({
        tone: "success",
        title: action === "approve" && item.isFeatured ? "Removed from featured" : DONE[action],
        body: item.guestName ? `From ${item.guestName}` : undefined,
      });
    } catch (err) {
      notify({ tone: "error", title: "Couldn't update this item", body: err instanceof Error ? err.message : undefined });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <Panel
      className="mt-5"
      title="Guest photos and videos"
      description={counts.pending > 0 ? `${counts.pending} waiting for review before they reach the live wall.` : "Nothing waiting for review."}
    >
      <div className="border-b border-adm-line-soft px-5 py-3.5 sm:px-6">
        <FilterChips
          label="Show"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => ({ value: f.value, label: f.label, count: counts[f.value] }))}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<ImageIcon size={20} aria-hidden />}
          title={filter === "pending" ? "All caught up" : "Nothing here"}
          body={filter === "pending" ? "New uploads from guests will appear here for you to approve." : undefined}
        />
      ) : (
        <ul className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
          {visible.map((item) => {
            const busy = savingId === item.id;
            return (
              <li key={item.id} className="flex flex-col overflow-hidden rounded-xl border border-adm-line bg-white">
                <div className="relative aspect-[4/5] bg-adm-rail">
                  {item.mediaType === "photo" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.mediaUrl}
                      alt={item.caption ? `Photo from ${item.guestName ?? "a guest"}: ${item.caption}` : `Photo from ${item.guestName ?? "a guest"}`}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <video src={item.mediaUrl} controls playsInline preload="metadata" className="h-full w-full object-contain" />
                  )}
                  <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                    <Badge tone="neutral">{item.mediaType === "photo" ? "Photo" : item.mediaType === "reel" ? "Reel" : "Video"}</Badge>
                    {item.isFeatured && (
                      <Badge tone="gold">
                        <Star size={11} aria-hidden /> Featured
                      </Badge>
                    )}
                  </div>
                  {busy && (
                    <div className="absolute inset-0 grid place-items-center bg-adm-rail/50 text-white">
                      <Loader2 size={22} className="animate-spin" aria-label="Saving" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate text-sm font-semibold text-adm-ink">{item.guestName ?? "A guest"}</p>
                    <time dateTime={item.createdAt} suppressHydrationWarning className="shrink-0 text-[12.5px] text-adm-faint">
                      {relativeTime(item.createdAt)}
                    </time>
                  </div>
                  {item.caption && <p className="mt-1 line-clamp-3 text-[13px] leading-relaxed text-adm-muted">{item.caption}</p>}

                  <div className="mt-auto flex flex-wrap gap-2 pt-4" aria-disabled={busy}>
                    {item.status === "pending" && (
                      <>
                        <ActionButton tone="primary" onClick={() => moderate(item, "approve")} icon={<Check size={15} aria-hidden />}>
                          Approve
                        </ActionButton>
                        <ActionButton tone="danger" onClick={() => moderate(item, "reject")} icon={<X size={15} aria-hidden />}>
                          Reject
                        </ActionButton>
                      </>
                    )}
                    {item.status === "approved" &&
                      (item.isFeatured ? (
                        <ActionButton onClick={() => moderate(item, "approve")} icon={<StarOff size={15} aria-hidden />}>
                          Unfeature
                        </ActionButton>
                      ) : (
                        <ActionButton tone="gold" onClick={() => moderate(item, "feature")} icon={<Star size={15} aria-hidden />}>
                          Feature
                        </ActionButton>
                      ))}
                    {item.status === "approved" && (
                      <ActionButton onClick={() => moderate(item, "hide")} icon={<EyeOff size={15} aria-hidden />}>
                        Hide
                      </ActionButton>
                    )}
                    {(item.status === "hidden" || item.status === "rejected") && (
                      <ActionButton tone="primary" onClick={() => moderate(item, "approve")} icon={<RotateCcw size={15} aria-hidden />}>
                        Put on the wall
                      </ActionButton>
                    )}
                    {item.status === "pending" && (
                      <ActionButton wide tone="gold" onClick={() => moderate(item, "feature")} icon={<Star size={15} aria-hidden />}>
                        Approve &amp; feature
                      </ActionButton>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
