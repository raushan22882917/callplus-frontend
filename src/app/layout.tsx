import type { Metadata } from "next"
import { Geist, Geist_Mono, Mozilla_Headline, Mozilla_Text } from "next/font/google"
import "./globals.css"
import { QueryProvider } from "@/components/providers/query-provider"
import { ThemeProvider, ThemedToaster, THEME_BOOT_SCRIPT } from "@/components/providers/theme-provider"
import { pwaMetadata, pwaViewport } from "./pwa-meta"
import { PwaRegister } from "@/components/pwa/pwa-register"
import { KEYWORDS, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/seo"

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" })
// The headline and text faces of the landing page, used by the whole app now.
const headline = Mozilla_Headline({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-mozilla-headline", display: "swap" })
const text = Mozilla_Text({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mozilla-text", display: "swap" })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: KEYWORDS,
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  openGraph: { type: "website", siteName: SITE_NAME, url: SITE_URL, title: SITE_TITLE, description: SITE_DESCRIPTION, locale: "en_IN" },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
  ...pwaMetadata,
}

export const viewport = pwaViewport

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en-IN" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body
        className={`${geist.variable} ${geistMono.variable} ${headline.variable} ${text.variable} font-sans antialiased min-h-screen bg-background text-foreground selection:bg-emerald-600/20`}
      >
        <ThemeProvider>
          <QueryProvider>
            {children}
            <ThemedToaster />
            <PwaRegister />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
