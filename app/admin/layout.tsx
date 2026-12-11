import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";

import AdminShell from "@/components/admin/AdminShell";
import { getAdminUser } from "@/lib/auth/getAdminUser";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-admin" });
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-admin-display",
});

export const metadata: Metadata = {
  title: "NishMay admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Pages redirect signed-out visitors; the layout just avoids drawing the nav for them.
  const admin = await getAdminUser();
  return (
    <div className={`${sans.variable} ${display.variable}`}>
      {admin ? <AdminShell email={admin.email ?? null}>{children}</AdminShell> : children}
    </div>
  );
}
