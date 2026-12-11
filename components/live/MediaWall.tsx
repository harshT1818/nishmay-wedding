"use client";

import {
  useMemo,
  useState,
} from "react";

import {
  Images,
  Play,
  Sparkles,
  Star,
} from "lucide-react";

import type {
  LiveMedia,
} from "@/lib/live/getLiveWeddingData";

import MediaLightbox from "@/components/live/MediaLightbox";

type MediaWallProps = {
  media: LiveMedia[];
};

type MediaRowProps = {
  media: LiveMedia[];
  direction: "left" | "right";
  duration: number;
  onOpen: (
    item: LiveMedia,
  ) => void;
};

function MediaItem({
  item,
  onOpen,
}: {
  item: LiveMedia;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Open wedding moment"
      className="group relative h-[118px] shrink-0 overflow-hidden rounded-[10px] bg-[#e8ded1] text-left outline-none ring-offset-2 ring-offset-[#f7f0e5] focus-visible:ring-2 focus-visible:ring-[#b45e43] sm:h-[150px] lg:h-[174px]"
    >
      {item.mediaType ===
      "photo" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.mediaUrl}
          alt={
            item.caption ??
            "Wedding moment"
          }
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-auto max-w-none object-contain transition duration-700 ease-out group-hover:scale-[1.025]"
        />
      ) : (
        <>
          <video
            src={item.mediaUrl}
            muted
            playsInline
            preload="metadata"
            className="h-full w-auto max-w-none object-contain"
          />

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-black/30 text-white shadow-lg backdrop-blur-md">
              <Play
                size={15}
                fill="currentColor"
              />
            </div>
          </div>
        </>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-75 transition-opacity duration-500 group-hover:opacity-100" />

      {(item.caption ||
        item.guestName) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-2.5 pb-2.5 pt-8">
          {item.caption && (
            <p className="max-w-[220px] truncate text-[10px] font-medium leading-4 text-white">
              {item.caption}
            </p>
          )}

          {item.guestName && (
            <p className="mt-0.5 truncate text-[7px] font-semibold uppercase tracking-[0.14em] text-white/70">
              {item.guestName}
            </p>
          )}
        </div>
      )}

      {item.isFeatured && (
        <div className="pointer-events-none absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-white/30 bg-[#fff8ec]/90 text-[#b45e43] shadow-sm backdrop-blur">
          <Star
            size={10}
            fill="currentColor"
          />
        </div>
      )}
    </button>
  );
}

function MediaRow({
  media,
  direction,
  duration,
  onOpen,
}: MediaRowProps) {
  if (media.length === 0) {
    return null;
  }

  return (
    <div className="media-row relative overflow-hidden py-[1px]">
      <div
        className={`flex w-max items-center gap-2 ${
          direction === "left"
            ? "media-track-left"
            : "media-track-right"
        }`}
        style={{
          animationDuration:
            `${duration}s`,
        }}
      >
        {media.map((item) => (
          <MediaItem
            key={item.id}
            item={item}
            onOpen={() =>
              onOpen(item)
            }
          />
        ))}
      </div>
    </div>
  );
}

export default function MediaWall({
  media,
}: MediaWallProps) {
  const [
    lightboxIndex,
    setLightboxIndex,
  ] =
    useState<number | null>(
      null,
    );

  const sortedMedia =
    useMemo(() => {
      return [...media].sort(
        (a, b) => {
          if (
            a.isFeatured &&
            !b.isFeatured
          ) {
            return -1;
          }

          if (
            !a.isFeatured &&
            b.isFeatured
          ) {
            return 1;
          }

          return (
            new Date(
              b.createdAt,
            ).getTime() -
            new Date(
              a.createdAt,
            ).getTime()
          );
        },
      );
    }, [media]);

  const rows = useMemo(() => {
    const row1: LiveMedia[] =
      [];
    const row2: LiveMedia[] =
      [];
    const row3: LiveMedia[] =
      [];

    sortedMedia.forEach(
      (item, index) => {
        if (index % 3 === 0) {
          row1.push(item);
        } else if (
          index % 3 === 1
        ) {
          row2.push(item);
        } else {
          row3.push(item);
        }
      },
    );

    return [
      row1,
      row2,
      row3,
    ];
  }, [sortedMedia]);

  function openMedia(
    item: LiveMedia,
  ) {
    const index =
      sortedMedia.findIndex(
        (mediaItem) =>
          mediaItem.id ===
          item.id,
      );

    if (index !== -1) {
      setLightboxIndex(index);
    }
  }

  if (
    sortedMedia.length === 0
  ) {
    return (
      <section className="px-5 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl border-y border-[#35151c]/10 py-11 text-center">
          <Images
            size={23}
            strokeWidth={1.4}
            className="mx-auto text-[#b45e43]"
          />

          <p className="mt-4 text-[9px] font-bold uppercase tracking-[0.28em] text-[#b45e43]">
            Moments
          </p>

          <h2 className="font-display mt-2 text-3xl tracking-[-0.045em] text-[#35151c]">
            The story begins here.
          </h2>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#76686a]">
            Photos and videos from
            the celebration will
            begin appearing here.
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="overflow-hidden pb-8 pt-7 sm:pb-11 sm:pt-9">
        <div className="px-5 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <div className="flex items-end justify-between gap-6">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles
                    size={13}
                    className="text-[#b45e43]"
                  />

                  <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#b45e43]">
                    Live moments
                  </p>
                </div>

                <h2 className="font-display mt-2 max-w-xl text-[clamp(2.3rem,7vw,4rem)] leading-[0.95] tracking-[-0.055em] text-[#35151c]">
                  From everyone,
                  <span className="font-editorial ml-2 italic text-[#b45e43]">
                    live.
                  </span>
                </h2>
              </div>

              <div className="hidden pb-1 text-right sm:block">
                <p className="font-display text-2xl text-[#35151c]">
                  {
                    sortedMedia.length
                  }
                </p>

                <p className="text-[8px] uppercase tracking-[0.18em] text-[#76686a]">
                  moments shared
                </p>
              </div>
            </div>

            <p className="mt-3 max-w-md text-[13px] leading-5 text-[#76686a]">
              Photos and videos
              captured by the people
              living the celebration.
            </p>
          </div>
        </div>

        <div className="relative mt-5 sm:mt-7">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-7 bg-gradient-to-r from-[#f7f0e5] via-[#f7f0e5]/80 to-transparent sm:w-20" />

          <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-7 bg-gradient-to-l from-[#f7f0e5] via-[#f7f0e5]/80 to-transparent sm:w-20" />

          <div className="space-y-2">
            <MediaRow
              media={rows[0]}
              direction="left"
              duration={68}
              onOpen={
                openMedia
              }
            />

            <MediaRow
              media={rows[1]}
              direction="right"
              duration={75}
              onOpen={
                openMedia
              }
            />

            <MediaRow
              media={rows[2]}
              direction="left"
              duration={64}
              onOpen={
                openMedia
              }
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 sm:hidden">
          <span className="h-px w-8 bg-[#b99155]/40" />

          <p className="text-[8px] uppercase tracking-[0.18em] text-[#8d7c7e]">
            {sortedMedia.length} moments shared
          </p>

          <span className="h-px w-8 bg-[#b99155]/40" />
        </div>

        <style jsx global>{`
          @keyframes mediaTrackLeft {
            from {
              transform: translateX(
                90vw
              );
            }

            to {
              transform: translateX(
                -100%
              );
            }
          }

          @keyframes mediaTrackRight {
            from {
              transform: translateX(
                -100%
              );
            }

            to {
              transform: translateX(
                90vw
              );
            }
          }

          .media-track-left {
            animation-name:
              mediaTrackLeft;
            animation-timing-function:
              linear;
            animation-iteration-count:
              infinite;
            will-change: transform;
          }

          .media-track-right {
            animation-name:
              mediaTrackRight;
            animation-timing-function:
              linear;
            animation-iteration-count:
              infinite;
            will-change: transform;
          }

          .media-row:hover
            .media-track-left,
          .media-row:hover
            .media-track-right {
            animation-play-state:
              paused;
          }

          @media (
            prefers-reduced-motion:
              reduce
          ) {
            .media-track-left,
            .media-track-right {
              animation: none;
            }

            .media-row {
              overflow-x: auto;
              scrollbar-width: none;
            }

            .media-row::-webkit-scrollbar {
              display: none;
            }
          }
        `}</style>
      </section>

      <MediaLightbox
        media={sortedMedia}
        activeIndex={
          lightboxIndex
        }
        onClose={() =>
          setLightboxIndex(
            null,
          )
        }
        onChange={
          setLightboxIndex
        }
      />
    </>
  );
}