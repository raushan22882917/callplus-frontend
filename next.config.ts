import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Where the browser may send API calls. Mirrors src/lib/api/client.ts.
const API_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.callplus.autobot360.com/api/v1";

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

// Static (header-based) Content-Security-Policy. Next.js needs inline scripts for
// hydration, so script-src keeps 'unsafe-inline' rather than moving every page to
// dynamic rendering for nonces; the policy still stops the page from loading code
// from, framing, or sending data to places it has no business talking to. That
// matters because sign-in tokens live in localStorage (see src/lib/stores/auth-store.ts).
const apiOrigin = originOf(API_URL);
const csp = [
  "default-src 'self'",
  // blob: = the Flow Studio microphone AudioWorklet; razorpay/facebook = checkout and WhatsApp sign-up;
  // our own API origin serves the chat widget script that the Chat widget designer previews in a frame
  `script-src 'self' 'unsafe-inline' blob: ${apiOrigin ?? ""} https://checkout.razorpay.com https://connect.facebook.net${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  [
    "connect-src 'self'",
    apiOrigin,
    "wss:", // realtime voice gateway for Flow Studio tests (address comes from the backend)
    "https://*.razorpay.com",
    "https://*.facebook.com",
    "https://connect.facebook.net",
    isDev ? "http://localhost:* ws://localhost:*" : null,
  ]
    .filter(Boolean)
    .join(" "),
  // our API origin = the chat widget designer's live preview frame
  ["frame-src https://*.razorpay.com https://*.facebook.com", apiOrigin].filter(Boolean).join(" "),
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.razorpay.com",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The Flow Studio test call uses the microphone; nothing here needs camera or location.
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
  ...(isDev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  compress: true,
  // Don't advertise the framework version.
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts"],
  },
  // Removed pages: old links and bookmarks land on the page that replaced them.
  async redirects() {
    // WhatsApp is only for connecting a number and sending messages; its dashboard, contacts,
    // opt-ins and campaigns were removed.
    const whatsapp = ["home", "calendar", "analytics", "contacts", "opt-ins"].map((page) => ({
      source: `/whatsapp/${page}`,
      destination: "/whatsapp",
      permanent: false,
    }));
    return [
      { source: "/integrations/hub", destination: "/integrations", permanent: true },
      // CallPlus is for Indian businesses; the answer about calls from other countries was removed.
      { source: "/answers/call-from-abroad-in-the-browser", destination: "/answers", permanent: true },
      ...whatsapp,
      {
        source: "/campaigns",
        has: [{ type: "query" as const, key: "channel", value: "whatsapp" }],
        destination: "/whatsapp/templates",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
