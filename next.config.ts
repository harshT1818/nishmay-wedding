import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Restricted Kankotri pages are read from /private by this route only.
  outputFileTracingIncludes: {
    "/api/invitations/[token]/card/[page]": ["./private/kankotri/**/*"],
  },
};

export default nextConfig;
