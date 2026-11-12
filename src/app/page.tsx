import type { Metadata } from "next"
import { LandingClient } from "@/components/landing/landing-client"

// Only the home page claims "/" as its canonical address.
export const metadata: Metadata = {
  alternates: {
    canonical: "/",
    types: { "text/plain": "/llms.txt" },
  },
}

export default function HomePage() {
  return <LandingClient />
}
