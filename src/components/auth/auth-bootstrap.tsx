"use client"

import * as React from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAuthStore } from "@/lib/stores/auth-store"
import { apiGetMe, apiGetTenantMe } from "@/lib/api/endpoints"
import { PageLoader } from "@/components/ui/page-loader"

export function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const accessToken = useAuthStore((state) => state.accessToken)
  const setCurrentUser = useAuthStore((state) => state.setCurrentUser)
  const setCurrentTenant = useAuthStore((state) => state.setCurrentTenant)
  const isInitialized = useAuthStore((state) => state.isInitialized)
  const setInitialized = useAuthStore((state) => state.setInitialized)

  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    // Wait for client rehydration
    const token = useAuthStore.getState().accessToken

    if (!token) {
      router.replace("/login")
      return
    }

    Promise.allSettled([apiGetMe(), apiGetTenantMe()]).then(([userRes, tenantRes]) => {
      if (userRes.status === "fulfilled") {
        setCurrentUser(userRes.value)
      }
      if (tenantRes.status === "fulfilled") {
        setCurrentTenant(tenantRes.value)
      }
      setInitialized(true)
      setLoading(false)
    })
  }, [router, setCurrentUser, setCurrentTenant, setInitialized])

  if (loading && !isInitialized) {
    return <PageLoader fullscreen messages={["Loading your workspace…", "Syncing calls and conversations…", "Getting your AI agents ready…"]} />
  }

  return <>{children}</>
}
