"use client"

import { ReactNode } from "react"
import { useAuthStore } from "@/lib/stores/auth-store"
import { PermissionCode } from "@/lib/types/api"

interface RequirePermissionProps {
  code: PermissionCode
  children: ReactNode
  fallback?: ReactNode
}

export function RequirePermission({
  code,
  children,
  fallback = null,
}: RequirePermissionProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)

  if (!hasPermission(code)) {
    return fallback ? <>{fallback}</> : null
  }

  return <>{children}</>
}

export function useHasPermission(code: PermissionCode): boolean {
  return useAuthStore((state) => state.hasPermission(code))
}
