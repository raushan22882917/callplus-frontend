import type { Metadata, Viewport } from "next"

/** Spread into layout.tsx's `metadata` export: `{ ...existing, ...pwaMetadata }`. */
export const pwaMetadata: Metadata = {
  manifest: "/manifest.webmanifest",
  applicationName: "CallPlus AI",
  appleWebApp: { capable: true, title: "CallPlus", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
  },
  formatDetection: { telephone: false },
}

/** `export const viewport = pwaViewport` in layout.tsx. */
export const pwaViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#065f46" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}
