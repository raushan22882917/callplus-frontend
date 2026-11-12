"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { apiGetMe, apiGetTenantMe } from "@/lib/api/endpoints"
import { useAuthStore } from "@/lib/stores/auth-store"

/** Landing page for the OIDC redirect: tokens arrive in the URL fragment
 * (never sent to a server or logged), are stored, and the user continues to
 * the dashboard. */
export default function SsoCallbackPage() {
  const router = useRouter()
  const setTokens = useAuthStore((s) => s.setTokens)
  const setCurrentUser = useAuthStore((s) => s.setCurrentUser)
  const setCurrentTenant = useAuthStore((s) => s.setCurrentTenant)
  const [error, setError] = React.useState<string | null>(null)
  const started = React.useRef(false)

  React.useEffect(() => {
    if (started.current) return
    started.current = true
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""))
    const access = params.get("access_token")
    const refresh = params.get("refresh_token")
    // Remove the tokens from the address bar / history immediately.
    window.history.replaceState(null, "", window.location.pathname)
    if (!access || !refresh) {
      setError("Sign-in did not complete. Please try again.")
      return
    }
    setTokens({ access_token: access, refresh_token: refresh, token_type: "bearer" })
    ;(async () => {
      try {
        const [user, tenant] = await Promise.all([apiGetMe(), apiGetTenantMe()])
        setCurrentUser(user)
        setCurrentTenant(tenant)
        toast.success(`Welcome, ${user.full_name}!`)
      } finally {
        router.replace("/dashboard")
      }
    })()
  }, [router, setTokens, setCurrentUser, setCurrentTenant])

  if (error) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm text-destructive">{error}</p>
        <a href="/login" className="text-sm underline">
          Back to sign in
        </a>
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
      <Spinner className="h-5 w-5 animate-spin" />
      Completing sign-in...
    </div>
  )
}
