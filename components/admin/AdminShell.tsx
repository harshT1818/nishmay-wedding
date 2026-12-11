"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutDashboard, Radio, Users } from "lucide-react";

import LogoutButton from "@/components/admin/LogoutButton";
import { ToastProvider } from "@/components/admin/toast";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/guests", label: "Guests", icon: Users },
  { href: "/admin/events", label: "Events", icon: CalendarDays },
  { href: "/admin/live", label: "Live", icon: Radio },
];

/**
 * Workspace chrome for every /admin page: a deep-teal rail on desktop,
 * a compact top bar with tabs on phones. Pages own their headings and actions.
 */
export default function AdminShell({
  email,
  children,
}: {
  email: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const initial = (email ?? "A").trim().charAt(0).toUpperCase();

  return (
    <ToastProvider>
      <div className="admin-ui min-h-screen bg-adm-canvas text-adm-ink lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <a
          href="#admin-main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:shadow"
        >
          Skip to content
        </a>

        {/* Desktop rail */}
        <aside className="adm-dark sticky top-0 hidden h-screen flex-col bg-adm-rail text-[#e6efee] lg:flex">
          <div className="flex items-center gap-3 px-6 pb-8 pt-7">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-adm-gold text-sm font-semibold tracking-wide text-adm-rail">
              NM
            </span>
            <div className="leading-tight">
              <p className="admin-display text-xl text-white">NishMay</p>
              <p className="text-xs text-[#9fb8b5]">Wedding admin</p>
            </div>
          </div>

          <nav aria-label="Admin" className="flex-1 px-3">
            <ul className="space-y-1">
              {NAV.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-adm-gold ${
                        active
                          ? "bg-adm-rail-2 text-white shadow-[inset_3px_0_0_var(--color-adm-gold)]"
                          : "text-[#b7cbc9] hover:bg-[#103735] hover:text-white"
                      }`}
                    >
                      <Icon
                        size={18}
                        aria-hidden
                        className={active ? "text-[#f0cf86]" : "text-[#7fa29e] group-hover:text-[#d4e3e1]"}
                      />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mx-3 mb-3 rounded-xl border border-white/10 px-4 py-3 text-xs text-[#9fb8b5]">
            <p className="font-medium text-[#e6efee]">14 – 15 Feb 2027</p>
            <p className="mt-0.5">Mumbai · Nishita &amp; Mayur</p>
          </div>

          <div className="border-t border-white/10 px-3 pb-4 pt-3">
            {email && (
              <div className="mb-1 flex items-center gap-3 px-3 py-2">
                <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#1d4f4b] text-xs font-semibold text-white">
                  {initial}
                </span>
                <p className="min-w-0 truncate text-xs text-[#b7cbc9]" title={email}>
                  {email}
                </p>
              </div>
            )}
            <LogoutButton />
          </div>
        </aside>

        {/* Phone / tablet bar */}
        <header className="adm-dark sticky top-0 z-40 bg-adm-rail text-white lg:hidden">
          <div className="flex h-14 items-center gap-3 px-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-adm-gold text-xs font-semibold text-adm-rail">NM</span>
            <p className="admin-display flex-1 text-lg">NishMay admin</p>
            <LogoutButton compact />
          </div>
          <nav aria-label="Admin" className="overflow-x-auto px-2 pb-2">
            <ul className="flex gap-1">
              {NAV.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <li key={href} className="flex-none">
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-adm-gold ${
                        active ? "bg-adm-gold font-semibold text-adm-rail" : "text-[#c5d6d4] hover:bg-white/10"
                      }`}
                    >
                      <Icon size={16} aria-hidden />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>

        <main id="admin-main" tabIndex={-1} className="min-w-0 outline-none">
          <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8 sm:py-10">{children}</div>
        </main>
      </div>
    </ToastProvider>
  );
}
