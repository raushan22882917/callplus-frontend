"use client"

import * as React from "react"
import { useAuthStore } from "@/lib/stores/auth-store"
// v4 (the pinned scroll story) stays in ./v4; v5 reuses its drawn art.
import { LandingV5 } from "./v5/landing-v5"

export function LandingClient() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Only trust the persisted session after mount, so server and client render the same markup.
  return <LandingV5 signedIn={mounted && Boolean(accessToken)} />
}
