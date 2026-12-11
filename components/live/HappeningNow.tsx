import {
  Clock3,
  MapPin,
  Navigation,
  Radio,
  Sparkles,
} from "lucide-react";

type LiveEvent = {
  id: string;
  name: string;
  slug: string;
  date: string | null;
  startTime: string | null;
  endTime?: string | null;
  venueName: string | null;
  locationName: string | null;
  address: string | null;
  mapsUrl: string | null;
  liveStatus:
    | "upcoming"
    | "live"
    | "completed"
    | "delayed";
  liveMessage: string | null;
};

type HappeningNowProps = {
  event: LiveEvent | null;
  events?: LiveEvent[];
};

function formatTime(
  time: string | null | undefined,
) {
  if (!time) {
    return null;
  }

  const [
    rawHour,
    rawMinute,
  ] = time.split(":");

  const hour =
    Number(rawHour);

  const minute =
    Number(rawMinute);

  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute)
  ) {
    return time;
  }

  const suffix =
    hour >= 12
      ? "PM"
      : "AM";

  const displayHour =
    hour % 12 || 12;

  return `${displayHour}:${String(
    minute,
  ).padStart(2, "0")} ${suffix}`;
}

function findNextEvent(
  currentEvent: LiveEvent | null,
  events: LiveEvent[],
) {
  const available =
    events.filter(
      (item) =>
        item.liveStatus !==
          "completed" &&
        item.id !==
          currentEvent?.id,
    );

  if (
    available.length === 0
  ) {
    return null;
  }

  const statusPriority: Record<
    LiveEvent["liveStatus"],
    number
  > = {
    live: 0,
    delayed: 1,
    upcoming: 2,
    completed: 3,
  };

  return [...available].sort(
    (a, b) => {
      const statusDifference =
        statusPriority[
          a.liveStatus
        ] -
        statusPriority[
          b.liveStatus
        ];

      if (
        statusDifference !== 0
      ) {
        return statusDifference;
      }

      const aDate =
        a.date ?? "";

      const bDate =
        b.date ?? "";

      if (aDate !== bDate) {
        return aDate.localeCompare(
          bDate,
        );
      }

      return (
        a.startTime ?? ""
      ).localeCompare(
        b.startTime ?? "",
      );
    },
  )[0];
}

function DecorativeMandala() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 h-[430px] w-[430px] -translate-x-1/2 -translate-y-1/2 opacity-[0.055] sm:h-[560px] sm:w-[560px]"
    >
      <div className="absolute inset-[8%] rounded-full border border-[#b99155]" />
      <div className="absolute inset-[18%] rotate-45 rounded-[28%] border border-[#b99155]" />
      <div className="absolute inset-[30%] rounded-full border border-[#b45e43]" />

      <div className="absolute left-1/2 top-[3%] h-[94%] w-px -translate-x-1/2 bg-[#b99155]" />

      <div className="absolute left-[3%] top-1/2 h-px w-[94%] -translate-y-1/2 bg-[#b99155]" />

      <div className="absolute left-1/2 top-1/2 h-[72%] w-px -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#b99155]" />

      <div className="absolute left-1/2 top-1/2 h-[72%] w-px -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-[#b99155]" />
    </div>
  );
}

export default function HappeningNow({
  event,
  events = [],
}: HappeningNowProps) {
  const nextEvent =
    findNextEvent(
      event,
      events,
    );

  /*
   * No event is currently live.
   * Give guests a clear "what's next?"
   * state instead of leaving a gap.
   */
  if (!event) {
    if (!nextEvent) {
      return null;
    }

    const nextTime =
      formatTime(
        nextEvent.startTime,
      );

    return (
      <section
        id="happening-now"
        className="px-5 pb-7 pt-6 sm:px-6 sm:pb-10 sm:pt-8"
      >
        <div className="mx-auto max-w-5xl">
          <div className="relative overflow-hidden rounded-[28px] border border-[#35151c]/10 bg-[#fffaf2]/55 px-5 py-8 sm:px-8 sm:py-10">
            <div
              aria-hidden="true"
              className="absolute -right-24 -top-28 h-64 w-64 rounded-full bg-[#d49a52]/12 blur-[80px]"
            />

            <DecorativeMandala />

            <div className="relative">
              <div className="flex items-center gap-2">
                <Clock3
                  size={13}
                  className="text-[#b45e43]"
                />

                <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#b45e43]">
                  Coming up
                </p>
              </div>

              <div className="mt-4 grid gap-7 sm:grid-cols-[1fr_auto] sm:items-end">
                <div>
                  <h1 className="font-display max-w-3xl text-[clamp(2.6rem,9vw,5rem)] leading-[0.92] tracking-[-0.06em] text-[#35151c]">
                    {
                      nextEvent.name
                    }
                  </h1>

                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[#76686a]">
                    {nextTime && (
                      <span className="flex items-center gap-1.5">
                        <Clock3
                          size={13}
                        />

                        {
                          nextTime
                        }
                      </span>
                    )}

                    {nextEvent.locationName && (
                      <span className="flex items-center gap-1.5">
                        <MapPin
                          size={13}
                        />

                        {
                          nextEvent.locationName
                        }
                      </span>
                    )}
                  </div>

                  {nextEvent.venueName && (
                    <p className="font-display mt-3 text-xl tracking-[-0.025em] text-[#5b2631]">
                      {
                        nextEvent.venueName
                      }
                    </p>
                  )}
                </div>

                {nextEvent.mapsUrl && (
                  <a
                    href={
                      nextEvent.mapsUrl
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-[#35151c]/15 px-5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#35151c] transition hover:border-[#35151c]/30 hover:bg-white/50"
                  >
                    <Navigation
                      size={13}
                    />

                    Directions
                  </a>
                )}
              </div>

              <div className="mt-7 flex items-center gap-3">
                <span className="h-px w-10 bg-[#b99155]/50" />
                <span className="text-[#b45e43]">
                  ❈
                </span>
                <span className="h-px w-24 bg-gradient-to-r from-[#b99155]/50 to-transparent" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const isDelayed =
    event.liveStatus ===
    "delayed";

  const isLive =
    event.liveStatus ===
    "live";

  const startTime =
    formatTime(
      event.startTime,
    );

  const endTime =
    formatTime(
      event.endTime,
    );

  const nextTime =
    formatTime(
      nextEvent?.startTime,
    );

  return (
    <section
      id="happening-now"
      className="px-5 pb-8 pt-5 sm:px-6 sm:pb-11 sm:pt-7"
    >
      <div className="mx-auto max-w-5xl">
        <div className="relative overflow-hidden rounded-[30px] bg-[#35151c] px-5 py-8 text-[#f8efe7] shadow-[0_24px_70px_rgba(53,21,28,0.18)] sm:px-9 sm:py-11">
          {/* Background atmosphere */}
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-28 h-[340px] w-[340px] rounded-full bg-[#b45e43]/28 blur-[100px]"
          />

          <div
            aria-hidden="true"
            className="absolute -bottom-40 -left-28 h-[380px] w-[380px] rounded-full bg-[#d49a52]/16 blur-[110px]"
          />

          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(255,246,230,.7) 0.65px, transparent 0.8px)",
              backgroundSize:
                "11px 11px",
            }}
          />

          <DecorativeMandala />

          <div className="relative">
            {/* Status */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span
                  className={`relative flex h-2.5 w-2.5 ${
                    isDelayed
                      ? "text-[#d49a52]"
                      : "text-[#f0b55c]"
                  }`}
                >
                  {(isLive ||
                    isDelayed) && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-50" />
                  )}

                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-current" />
                </span>

                <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#d8bd8c]">
                  {isDelayed
                    ? "Schedule update"
                    : isLive
                      ? "Happening now"
                      : "Current celebration"}
                </p>
              </div>

              {isLive && (
                <div className="hidden items-center gap-1.5 rounded-full border border-[#d8bd8c]/20 bg-white/[0.05] px-3 py-1.5 sm:flex">
                  <Radio
                    size={11}
                    className="text-[#f0b55c]"
                  />

                  <span className="text-[7px] font-bold uppercase tracking-[0.18em] text-[#f8efe7]/70">
                    Live
                  </span>
                </div>
              )}
            </div>

            {/* Event title */}
            <div className="mt-7 max-w-4xl">
              <p className="font-editorial text-[13px] italic text-[#d8bd8c]/80">
                Nishita &amp; Mayur
              </p>

              <h1 className="font-display mt-1 text-[clamp(3rem,12vw,6.8rem)] leading-[0.83] tracking-[-0.068em] text-[#fff8ed]">
                {event.name}
              </h1>

              {event.liveMessage && (
                <p className="font-editorial mt-6 max-w-2xl text-[17px] italic leading-7 text-[#f8efe7]/80 sm:text-xl">
                  “{
                    event.liveMessage
                  }”
                </p>
              )}
            </div>

            {/* Main info */}
            <div className="mt-8 border-t border-white/10 pt-6">
              <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
                <div>
                  <div className="flex flex-wrap gap-x-6 gap-y-3">
                    {startTime && (
                      <div className="flex items-center gap-2">
                        <Clock3
                          size={14}
                          className="text-[#d8bd8c]"
                        />

                        <div>
                          <p className="text-[7px] font-bold uppercase tracking-[0.18em] text-[#d8bd8c]/65">
                            Time
                          </p>

                          <p className="mt-0.5 text-xs font-medium text-[#f8efe7]">
                            {startTime}
                            {endTime
                              ? ` – ${endTime}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    )}

                    {(event.venueName ||
                      event.locationName) && (
                      <div className="flex items-start gap-2">
                        <MapPin
                          size={14}
                          className="mt-0.5 shrink-0 text-[#d8bd8c]"
                        />

                        <div>
                          <p className="text-[7px] font-bold uppercase tracking-[0.18em] text-[#d8bd8c]/65">
                            Venue
                          </p>

                          {event.venueName && (
                            <p className="mt-0.5 text-xs font-medium text-[#f8efe7]">
                              {
                                event.venueName
                              }
                            </p>
                          )}

                          {event.locationName && (
                            <p className="mt-0.5 text-[10px] text-[#f8efe7]/55">
                              {
                                event.locationName
                              }
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {event.address && (
                    <p className="mt-5 max-w-xl text-[10px] leading-5 text-[#f8efe7]/45">
                      {event.address}
                    </p>
                  )}
                </div>

                {event.mapsUrl && (
                  <a
                    href={
                      event.mapsUrl
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex min-h-12 w-fit items-center gap-2.5 rounded-full bg-[#f8efe7] px-5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#35151c] shadow-[0_10px_30px_rgba(0,0,0,0.12)] transition duration-300 hover:-translate-y-0.5 hover:bg-white"
                  >
                    <Navigation
                      size={14}
                    />

                    Get directions
                  </a>
                )}
              </div>
            </div>

            {/* Tiny visual sign-off */}
            <div className="mt-7 flex items-center gap-2 text-[#d8bd8c]/65">
              <Sparkles
                size={11}
              />

              <span className="text-[8px] uppercase tracking-[0.2em]">
                Celebrate with us
              </span>
            </div>
          </div>
        </div>

        {/* Up next */}
        {nextEvent && (
          <div className="mx-2 border-b border-[#35151c]/10 px-1 py-4 sm:mx-4 sm:flex sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-baseline gap-3">
              <span className="shrink-0 text-[8px] font-bold uppercase tracking-[0.22em] text-[#b45e43]">
                Up next
              </span>

              <span className="truncate font-display text-lg tracking-[-0.025em] text-[#35151c] sm:text-xl">
                {nextEvent.name}
              </span>
            </div>

            <div className="mt-1 flex shrink-0 items-center gap-2 pl-[61px] text-[10px] text-[#76686a] sm:mt-0 sm:pl-0">
              {nextTime && (
                <span>
                  {nextTime}
                </span>
              )}

              {nextTime &&
                nextEvent.locationName && (
                  <span className="text-[#b99155]">
                    •
                  </span>
                )}

              {nextEvent.locationName && (
                <span className="truncate">
                  {
                    nextEvent.locationName
                  }
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}