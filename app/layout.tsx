import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  // Unset → Next uses the deployment URL (e.g. VERCEL_PROJECT_PRODUCTION_URL).
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
    : undefined,
  title: "Nishita & Mayur · 14–15 February 2027",
  description: "The wedding celebrations of Nishita & Mayur, Mumbai, 14 & 15 February 2027.",
};

export const viewport: Viewport = {
  themeColor: "#0b2b2a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
