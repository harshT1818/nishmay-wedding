import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-admin" });
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-admin-display",
});

export const metadata: Metadata = {
  title: "Sign in · NishMay admin",
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${sans.variable} ${display.variable}`}>{children}</div>;
}
