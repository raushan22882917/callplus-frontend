import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, type RenderOptions } from "@testing-library/react"
import type { ReactElement } from "react"
import { useAuthStore } from "@/lib/stores/auth-store"
import type { CurrentUser, PermissionCode, Tenant } from "@/lib/types/api"

/** Renders with a fresh react-query client that never retries, so failures show up at once. */
export function renderWithQuery(ui: ReactElement, options?: RenderOptions) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>, options)
}

/** Signs a fake user in to the auth store (nothing touches the network). */
export function signIn(role: CurrentUser["role_name"] = "OWNER", permissions: PermissionCode[] = []) {
  useAuthStore.setState({
    currentTenant: { id: "tenant-1", name: "Demo Salon", slug: "demo-salon" } as Tenant,
    currentUser: {
      user_id: "user-1",
      email: "owner@example.com",
      full_name: "Owner",
      tenant_id: "tenant-1",
      role_name: role,
      permission_codes: permissions,
      is_platform_admin: false,
    },
    permissionCodes: permissions,
    isAuthenticated: true,
  })
}
