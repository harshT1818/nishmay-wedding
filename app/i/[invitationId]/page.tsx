import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";

import { inviteFontVariables } from "./fonts";
import { WeddingExperienceProvider } from "@/components/invitation/WeddingExperience";
import CardKeepsake from "@/components/kankotri/CardKeepsake";
import Celebrations from "@/components/kankotri/Celebrations";
import CoverHero from "@/components/kankotri/CoverHero";
import Family from "@/components/kankotri/Family";
import Finale from "@/components/kankotri/Finale";
import Gate from "@/components/kankotri/Gate";
import Invocation from "@/components/kankotri/Invocation";
import Letter from "@/components/kankotri/Letter";
import Moments from "@/components/kankotri/Moments";
import RSVPPanel from "@/components/kankotri/RSVPPanel";
import Saptapadi from "@/components/kankotri/Saptapadi";
import Tithi from "@/components/kankotri/Tithi";
import TopBar from "@/components/kankotri/TopBar";
import {
  allowedCardPages,
  buildCeremonies,
  countdownTarget,
  PRIVATE_CARD_PAGES,
} from "@/lib/invitations/ceremonies";
import { invitedDates } from "@/content/kankotri";
import { resolveInvitation as resolveUncached } from "@/lib/invitations/resolveInvitation";
import type { WeddingEvent } from "@/types/invitation";

type InvitationPageProps = {
  params: Promise<{ invitationId: string }>;
};

/** The days a guest is invited on: the DB date, else the printed card's. */
function invitedDatesFor(events: WeddingEvent[]) {
  return invitedDates([
    ...events.flatMap((e) => (e.isoDate ? [e.isoDate] : [])),
    ...buildCeremonies(events).flatMap((v) => (v.startsAt ? [v.startsAt.slice(0, 10)] : [])),
  ]);
}

// One lookup per request, shared by the metadata and the page.
const resolveInvitation = cache(resolveUncached);

// Personal links: keep them out of search engines. The preview names only the
// days this guest is invited on, never their name.
export async function generateMetadata({ params }: InvitationPageProps): Promise<Metadata> {
  const { invitationId } = await params;
  const resolved = await resolveInvitation(invitationId);
  const dates = resolved ? invitedDatesFor(resolved.invitation.events).plain : invitedDates([]).plain;
  return {
    title: "Nishita weds Mayur · Shubh Vivah",
    description: `You're invited · ${dates} · Mumbai`,
    robots: { index: false, follow: false },
    openGraph: {
      title: "Nishita weds Mayur",
      description: `Shubh Vivah · ${dates} · Mumbai`,
      // ?v= busts WhatsApp's preview cache when the image changes.
      type: "website",
      siteName: "Nishita weds Mayur",
      images: [
        {
          url: "/kankotri/og-cover.jpg?v=3",
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: "Nishita weds Mayur",
        },
      ],
    },
  };
}

export default async function InvitationPage({ params }: InvitationPageProps) {
  const { invitationId } = await params;
  const resolved = await resolveInvitation(invitationId);

  if (!resolved) {
    notFound();
  }

  const { invitation, isDemo } = resolved;
  const isOpen = invitation.isOpen === true;
  const rsvpStatus = isDemo || isOpen ? null : (invitation.rsvpStatus ?? null);
  const ceremonyViews = buildCeremonies(invitation.events);
  // Everything on the page speaks only of this guest's own ceremonies.
  const hasWedding = ceremonyViews.some((v) => v.kind === "parinay");
  const dates = invitedDatesFor(invitation.events);

  // Shared pages are public files; ceremony pages come from the guarded route.
  const token = encodeURIComponent(invitationId);
  const cardPages = allowedCardPages(ceremonyViews).map((page) => ({
    page,
    src: (PRIVATE_CARD_PAGES as readonly number[]).includes(page)
      ? `/api/invitations/${token}/card/${page}`
      : `/kankotri/pages/page-${page}.webp`,
  }));

  return (
    <div className={inviteFontVariables}>
      <WeddingExperienceProvider>
        <Gate guestName={invitation.guestName} />
        <TopBar showRsvp={!isOpen} />

        <main className="k-sans min-h-screen overflow-x-clip bg-night text-ivory">
          <CoverHero datesLine={dates.line} />
          <Invocation />
          <Letter
            guestName={invitation.guestName}
            hasWedding={hasWedding}
            ceremonies={ceremonyViews.filter((v) => v.kind !== "parinay").map((v) => v.title)}
          />
          <Moments />
          <Tithi
            target={countdownTarget(ceremonyViews)}
            dates={invitation.events.flatMap((e) => (e.isoDate ? [e.isoDate] : []))}
          />
          <Celebrations items={ceremonyViews} />
          <Saptapadi />
          <Family />
          {/* An open link goes to many people; one shared reply would mean nothing. */}
          {!isOpen && <RSVPPanel token={invitationId} initialStatus={rsvpStatus} demo={isDemo} />}
          <CardKeepsake pages={cardPages} />
        </main>

        <Finale dates={dates.short} />
      </WeddingExperienceProvider>
    </div>
  );
}
