"use client"

import * as React from "react"
import { useAuthStore } from "@/lib/stores/auth-store"
// Earlier versions stay in ./v4 and ./v5; v6 reuses v5's words (./v5/content).
import { LandingV6 } from "./v6/landing-v6"

export function LandingClient() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Only trust the persisted session after mount, so server and client render the same markup.
  return <LandingV6 signedIn={mounted && Boolean(accessToken)} />
}
