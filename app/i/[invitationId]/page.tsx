import type { Metadata } from "next";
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
import { resolveInvitation } from "@/lib/invitations/resolveInvitation";
import { getRSVPStatus } from "@/lib/rsvp/getRSVPStatus";

type InvitationPageProps = {
  params: Promise<{ invitationId: string }>;
};

// Personal links: keep them out of search engines and link previews generic.
export const metadata: Metadata = {
  title: "Nishita weds Mayur · Shubh Vivah",
  description: "You're invited · 14 & 15 February 2027 · Mumbai",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Nishita weds Mayur",
    description: "Shubh Vivah · 14 & 15 February 2027 · Mumbai",
    images: [{ url: "/kankotri/og-cover.jpg", width: 1200, height: 742 }],
  },
};

export default async function InvitationPage({ params }: InvitationPageProps) {
  const { invitationId } = await params;
  const resolved = await resolveInvitation(invitationId);

  if (!resolved) {
    notFound();
  }

  const { invitation, isDemo } = resolved;
  const isOpen = invitation.isOpen === true;
  const rsvpStatus = isDemo || isOpen ? null : await getRSVPStatus(invitation.id);
  const ceremonyViews = buildCeremonies(invitation.events);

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
          <CoverHero />
          <Invocation />
          <Letter guestName={invitation.guestName} />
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

        <Finale />
      </WeddingExperienceProvider>
    </div>
  );
}
