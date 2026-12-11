import { redirect } from "next/navigation";

import Dashboard from "@/components/admin/Dashboard";
import { buildDashboard } from "@/lib/admin/dashboard";
import { getAdminUser } from "@/lib/auth/getAdminUser";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function AdminDashboardPage() {
  const admin = await getAdminUser();

  if (!admin) {
    redirect("/login");
  }

  const supabase = createServerSupabaseClient();

  const [guestsResult, invitationsResult, rsvpsResult, eventsResult, linksResult] = await Promise.all([
    supabase.from("guests").select("id, display_name, max_guests, is_active"),
    supabase.from("invitations").select("id, guest_id, status, created_at").order("created_at", { ascending: false }),
    supabase.from("rsvps").select("invitation_id, status, submitted_at, updated_at"),
    supabase
      .from("events")
      .select("id, name, slug, date, start_time, venue_name, location_name, maps_url, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase.from("invitation_events").select("invitation_id, event_id"),
  ]);

  for (const result of [guestsResult, invitationsResult, rsvpsResult, eventsResult, linksResult]) {
    if (result.error) {
      throw new Error(result.error.message);
    }
  }

  const data = buildDashboard({
    guests: guestsResult.data ?? [],
    invitations: invitationsResult.data ?? [],
    rsvps: rsvpsResult.data ?? [],
    events: eventsResult.data ?? [],
    invitationEvents: linksResult.data ?? [],
  });

  return <Dashboard data={data} />;
}
