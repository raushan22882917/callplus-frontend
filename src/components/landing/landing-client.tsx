"use client"

import * as React from "react"
import { useAuthStore } from "@/lib/stores/auth-store"
import { LandingV4 } from "./v4/landing-v4"

export function LandingClient() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Only trust the persisted session after mount, so server and client render the same markup.
  return <LandingV4 signedIn={mounted && Boolean(accessToken)} />
}
