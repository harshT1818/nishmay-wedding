import {
  getLiveWeddingData,
} from "@/lib/live/getLiveWeddingData";

import HappeningNow from "@/components/live/HappeningNow";
import LiveFeed from "@/components/live/LiveFeed";
import UploadMoment from "@/components/live/UploadMoment";
import MediaWall from "@/components/live/MediaWall";
import LiveAutoRefresh from "@/components/live/LiveAutoRefresh";
import StickyLiveBar from "@/components/live/StickyLiveBar";

export const dynamic =
  "force-dynamic";

export default async function LivePage() {
  const {
    events,
    liveEvent,
    updates,
    media,
  } = await getLiveWeddingData();

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#f7f0e5] text-[#261b1d]">
      <LiveAutoRefresh />

      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -left-40 -top-52 h-[440px] w-[440px] rounded-full bg-[#d49a52]/10 blur-[120px]" />

        <div className="absolute -right-52 top-[34%] h-[480px] w-[480px] rounded-full bg-[#b45e43]/10 blur-[130px]" />

        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(53,21,28,.45) 0.65px, transparent 0.8px)",
            backgroundSize:
              "10px 10px",
          }}
        />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="px-4 pt-3 sm:px-6 sm:pt-5">
          <div className="mx-auto flex max-w-5xl items-start justify-between gap-3 border-b border-[#35151c]/10 pb-3">
            <div className="min-w-0">
              <p className="font-display whitespace-nowrap text-[20px] tracking-[-0.045em] text-[#35151c] sm:text-2xl">
                Nishita
                <span className="font-editorial mx-1.5 italic text-[#b45e43] sm:mx-2">
                  ×
                </span>
                Mayur
              </p>

              <p className="mt-0.5 text-[7px] font-bold uppercase tracking-[0.18em] text-[#b45e43] sm:text-[8px] sm:tracking-[0.22em]">
                #NishMayKiShaadi
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end pt-0.5">
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2 shrink-0 text-[#b45e43]">
                  {liveEvent?.liveStatus === "live" && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-45" />
                  )}

                  <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
                </span>

                <span className="whitespace-nowrap text-[8px] font-bold uppercase tracking-[0.1em] text-[#b45e43] sm:text-[9px]">
                  {liveEvent?.liveStatus === "live"
                    ? "Live"
                    : "Updating"}
                </span>
              </div>

              <span className="mt-0.5 hidden whitespace-nowrap text-[7px] font-semibold uppercase tracking-[0.1em] text-[#6f6264] sm:block">
                Wedding Live
              </span>
            </div>
          </div>
        </header>

        {/* Main event */}
        <HappeningNow
          event={liveEvent}
          events={events}
        />

        {/* Decorative transition */}
        <div className="mx-auto flex max-w-3xl items-center justify-center gap-2 px-4 py-0 text-[#b99155]">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#b99155]/35" />

          <span className="text-[8px]">
            ✦
          </span>

          <span className="text-[13px] text-[#b45e43]">
            ❈
          </span>

          <span className="text-[8px]">
            ✦
          </span>

          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#b99155]/35" />
        </div>

        {/* Guest moments */}
        <MediaWall
          media={media}
        />

        {/* Upload */}
        <UploadMoment
          eventId={
            liveEvent?.id ?? null
          }
        />

        {/* Live updates */}
        <LiveFeed
          updates={updates}
        />

        {/* Footer */}
        <footer className="px-4 pb-24 pt-1 sm:px-6 sm:pb-10">
          <div className="mx-auto max-w-4xl border-t border-[#35151c]/10 pt-5 text-center">
            <div className="mb-3 flex items-center justify-center gap-2 text-[#b99155]">
              <span className="h-px w-8 bg-[#b99155]/35" />

              <span className="text-[11px] text-[#b45e43]">
                ❈
              </span>

              <span className="h-px w-8 bg-[#b99155]/35" />
            </div>

            <p className="font-display text-xl tracking-[-0.04em] text-[#35151c] sm:text-2xl">
              Nishita &amp; Mayur
            </p>

            <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.22em] text-[#b45e43]">
              #NishMayKiShaadi
            </p>

            <p className="font-editorial mt-2 text-xs italic text-[#76686a]">
              Every moment becomes a
              memory.
            </p>
          </div>
        </footer>
      </div>

      <StickyLiveBar
        event={liveEvent}
      />
    </main>
  );
}