import type { Metadata } from "next"
import { mozillaHeadline as headline, mozillaText as text } from "./mozilla-fonts"
import "./globals.css"
import { QueryProvider } from "@/components/providers/query-provider"
import { ThemeProvider, ThemedToaster, THEME_BOOT_SCRIPT } from "@/components/providers/theme-provider"
import { pwaMetadata, pwaViewport } from "./pwa-meta"
import { PwaRegister } from "@/components/pwa/pwa-register"
import { KEYWORDS, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/seo"

// Fallback CSS variable classes so builds never fail offline or behind a proxy
const geistVariable = "font-sans"
const geistMonoVariable = "font-mono"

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
        className={`${geistVariable} ${geistMonoVariable} ${headline.variable} ${text.variable} font-sans antialiased min-h-screen bg-background text-foreground selection:bg-emerald-600/20`}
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
