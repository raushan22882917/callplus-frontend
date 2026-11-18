import localFont from "next/font/local"

// Self-hosted (latin subset) so a build never depends on reaching Google Fonts.
export const mozillaHeadline = localFont({
  src: [
    { path: "./fonts/mozilla-headline-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/mozilla-headline-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-mozilla-headline",
  display: "swap",
})

export const mozillaText = localFont({
  src: [
    { path: "./fonts/mozilla-text-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/mozilla-text-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/mozilla-text-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-mozilla-text",
  display: "swap",
})
