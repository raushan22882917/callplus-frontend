"use client"

import * as React from "react"
import { useAuthStore } from "@/lib/stores/auth-store"
import { LandingV3 } from "./v3/landing-v3"

export function LandingClient() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Only trust the persisted session after mount, so server and client render the same markup.
  return <LandingV3 signedIn={mounted && Boolean(accessToken)} />
}
