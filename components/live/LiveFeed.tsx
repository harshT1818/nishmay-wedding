"use client";

import {
  BellRing,
  Pin,
  Sparkles,
} from "lucide-react";

import type {
  WeddingUpdate,
} from "@/lib/live/getLiveWeddingData";

type LiveFeedProps = {
  updates: WeddingUpdate[];
};

function formatPublishedTime(
  value: string,
) {
  return new Date(
    value,
  ).toLocaleTimeString(
    "en-IN",
    {
      hour: "numeric",
      minute: "2-digit",
    },
  );
}

export default function LiveFeed({
  updates,
}: LiveFeedProps) {
  return (
    <section
      id="live-updates"
      className="px-5 py-10 sm:px-6 sm:py-14"
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-2">
          <BellRing
            size={13}
            className="text-[#b45e43]"
          />

          <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#b45e43]">
            From the celebration
          </p>
        </div>

        <h2 className="font-display mt-2 text-[clamp(2.6rem,9vw,4.8rem)] leading-[0.95] tracking-[-0.055em] text-[#35151c]">
          Wedding
          <span className="font-editorial ml-2 italic text-[#b45e43]">
            updates.
          </span>
        </h2>

        <p className="mt-4 max-w-md text-[13px] leading-5 text-[#76686a]">
          Everything you need to
          know as the day unfolds.
        </p>

        {updates.length === 0 ? (
          <div className="mt-10 border-y border-[#35151c]/10 py-10">
            <Sparkles
              size={20}
              strokeWidth={1.4}
              className="text-[#b99155]"
            />

            <p className="font-display mt-4 text-2xl tracking-[-0.035em] text-[#35151c]">
              Nothing to announce
              yet.
            </p>

            <p className="mt-2 text-sm leading-6 text-[#76686a]">
              Updates will appear
              here once the
              celebration begins.
            </p>
          </div>
        ) : (
          <div className="relative mt-10">
            <div className="absolute bottom-4 left-[5px] top-3 w-px bg-gradient-to-b from-[#b45e43]/60 via-[#b99155]/25 to-transparent sm:left-[88px]" />

            <div className="space-y-0">
              {updates.map(
                (
                  update,
                  index,
                ) => {
                  const isFirst =
                    index === 0;

                  return (
                    <article
                      key={
                        update.id
                      }
                      className="relative pb-9 sm:grid sm:grid-cols-[70px_1fr] sm:gap-8 sm:pb-10"
                    >
                      <div className="hidden pt-[2px] text-right sm:block">
                        <p className="text-[10px] font-semibold text-[#8e4438]">
                          {formatPublishedTime(
                            update.publishedAt,
                          )}
                        </p>
                      </div>

                      <span
                        className={`absolute left-0 top-[4px] z-10 h-[11px] w-[11px] rounded-full border-2 border-[#f7f0e5] sm:left-[83px] ${
                          isFirst
                            ? "bg-[#b45e43] shadow-[0_0_0_5px_rgba(180,94,67,0.10)]"
                            : "bg-[#b99155]"
                        }`}
                      />

                      <div className="pl-7 sm:pl-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#8e4438] sm:hidden">
                            {formatPublishedTime(
                              update.publishedAt,
                            )}
                          </p>

                          {isFirst && (
                            <span className="inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-[0.16em] text-[#b45e43]">
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#b45e43] opacity-50" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#b45e43]" />
                              </span>

                              Latest
                            </span>
                          )}

                          {update.isPinned && (
                            <span className="inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-[0.16em] text-[#b99155]">
                              <Pin
                                size={
                                  9
                                }
                              />

                              Pinned
                            </span>
                          )}
                        </div>

                        <h3
                          className={`font-display mt-2 break-words tracking-[-0.04em] text-[#35151c] ${
                            update.isPinned
                              ? "text-[27px] leading-[1.05] sm:text-3xl"
                              : "text-[23px] leading-[1.1] sm:text-[27px]"
                          }`}
                        >
                          {
                            update.title
                          }
                        </h3>

                        {update.message && (
                          <p className="mt-2 max-w-xl break-words text-[13px] leading-6 text-[#76686a] sm:text-sm">
                            {
                              update.message
                            }
                          </p>
                        )}

                        {update.isPinned && (
                          <div className="mt-4 h-px w-16 bg-gradient-to-r from-[#b99155] to-transparent" />
                        )}
                      </div>
                    </article>
                  );
                },
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}