import type { Metadata } from "next"
import { LandingClient } from "@/components/landing/landing-client"
import { JsonLd } from "@/components/seo/json-ld"
import { HOME_DESCRIPTION, HOME_TITLE, homeJsonLd } from "@/lib/seo"
import { TIERS } from "@/lib/plans"

// Only the home page claims "/" as its canonical address.
export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: "/",
    types: { "text/plain": "/llms.txt" },
  },
  openGraph: { title: HOME_TITLE, description: HOME_DESCRIPTION, url: "/" },
  twitter: { title: HOME_TITLE, description: HOME_DESCRIPTION },
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeJsonLd(TIERS)} />
      <LandingClient />
    </>
  )
}
