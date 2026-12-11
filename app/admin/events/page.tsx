import { redirect } from "next/navigation";

import EventAdmin from "@/components/admin/EventAdmin";
import { cardHintFor } from "@/lib/admin/cardHints";
import { getAdminUser } from "@/lib/auth/getAdminUser";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function EventsAdminPage() {
  const admin = await getAdminUser();

  if (!admin) {
    redirect("/login");
  }

  const supabase = createServerSupabaseClient();

  const { data: events, error } = await supabase
    .from("events")
    .select(`
      id,
      name,
      slug,
      date,
      start_time,
      end_time,
      location_name,
      venue_name,
      address,
      maps_url,
      description,
      dress_code,
      instructions,
      is_active,
      sort_order
    `)
    .order("sort_order", {
      ascending: true,
    });

  if (error) {
    throw new Error(error.message);
  }

  const hints = Object.fromEntries((events ?? []).map((event) => [event.id, cardHintFor(event.slug, event.name)]));

  return <EventAdmin events={events ?? []} hints={hints} />;
}
