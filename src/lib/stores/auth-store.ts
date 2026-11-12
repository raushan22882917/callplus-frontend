import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { CurrentUser, Tenant, PermissionCode, TokenPair } from "@/lib/types/api"

/**
 * Auth store for Call Center SaaS.
 * Handles authentication, token persistence, and role/permission normalization.
 * NOTE: Storing access and refresh tokens in localStorage via Zustand persistence
 * provides seamless session recovery across page refreshes.
 * In a future production iteration, moving refresh tokens to httpOnly cookies
 * would provide defense against cross-site scripting (XSS) attacks.
 */

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  currentUser: CurrentUser | null
  currentTenant: Tenant | null
  permissionCodes: PermissionCode[]
  isAuthenticated: boolean
  isInitialized: boolean

  setTokens: (tokens: TokenPair) => void
  setCurrentUser: (user: CurrentUser) => void
  setCurrentTenant: (tenant: Tenant) => void
  clearAuth: () => void
  hasPermission: (code: PermissionCode) => boolean
  setInitialized: (val: boolean) => void
}

const PERMISSION_MAP: Record<string, PermissionCode> = {
  // Colon-separated legacy aliases mapped to official backend dot-separated codes
  "calls:create": "calls.manage",
  "calls:manage": "calls.manage",
  "calls:read": "calls.read",
  "tickets:create": "tickets.manage",
  "tickets:manage": "tickets.manage",
  "tickets:read": "tickets.read",
  "customers:create": "customers.manage",
  "customers:delete": "customers.manage",
  "customers:manage": "customers.manage",
  "customers:read": "customers.read",
  "campaigns:create": "campaigns.manage",
  "campaigns:manage": "campaigns.manage",
  "campaigns:read": "campaigns.read",
  "agents:create": "agents.manage",
  "agents:manage": "agents.manage",
  "agents:read": "agents.read",
  "billing:manage": "billing.manage",
  "settings:manage": "settings.manage",
  "users:manage": "users.manage",
  "users:create": "users.manage",
  "users:read": "users.read",
  "integrations:manage": "integrations.manage",
  "integrations:read": "integrations.read",
  "phone_numbers:create": "agents.manage",
  "phone_numbers:manage": "agents.manage",
  "phone_numbers:read": "agents.read",
  "workflows:create": "workflows.manage",
  "workflows:manage": "workflows.manage",
  "workflows:read": "workflows.read",
  "conversations:manage": "conversations.manage",
  "conversations:read": "conversations.read",
  "payments:create": "payments.manage",
  "payments:manage": "payments.manage",
  "payments:read": "payments.read",
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      currentUser: null,
      currentTenant: null,
      permissionCodes: [],
      isAuthenticated: false,
      isInitialized: false,

      setTokens: (tokens: TokenPair) =>
        set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          isAuthenticated: true,
        }),

      setCurrentUser: (user: CurrentUser) =>
        set({
          currentUser: user,
          permissionCodes: user.permission_codes || [],
        }),

      setCurrentTenant: (tenant: Tenant) =>
        set({
          currentTenant: tenant,
        }),

      clearAuth: () =>
        set({
          accessToken: null,
          refreshToken: null,
          currentUser: null,
          currentTenant: null,
          permissionCodes: [],
          isAuthenticated: false,
        }),

      hasPermission: (code: PermissionCode) => {
        const { permissionCodes, currentUser } = get()
        if (currentUser?.role_name === "OWNER") return true

        const mappedCode = PERMISSION_MAP[code] || code

        if (mappedCode === "assistant.use" || code === "assistant.use") {
          const role = (currentUser?.role_name || "").toUpperCase()
          const builtInRoles = ["OWNER", "ADMIN", "MANAGER", "SUPERVISOR", "AGENT", "ANALYST", "BILLING"]
          if (builtInRoles.includes(role) || !currentUser?.role_name) return true
        }
        return permissionCodes.includes(mappedCode) || permissionCodes.includes(code)
      },

      setInitialized: (val: boolean) =>
        set({
          isInitialized: val,
        }),
    }),
    {
      name: "cc-auth-storage",
      storage: createJSONStorage(() => {
        if (typeof window !== "undefined") {
          return window.localStorage
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
      }),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        currentUser: state.currentUser,
        currentTenant: state.currentTenant,
        permissionCodes: state.permissionCodes,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
