import axios, { AxiosError, InternalAxiosRequestConfig } from "axios"
import { useAuthStore } from "@/lib/stores/auth-store"
import { TokenPair } from "@/lib/types/api"

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://api.callplus.autobot360.com/api/v1"

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// Track token refresh state to avoid multiple simultaneous refresh calls
let isRefreshing = false
let failedQueue: Array<{
  resolve: (value?: unknown) => void
  reject: (reason?: unknown) => void
}> = []

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error)
    } else {
      promise.resolve(token)
    }
  })
  failedQueue = []
}

// Request Interceptor: inject Bearer token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response Interceptor: handle 401 with automatic token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean
    }

    // If 401 and request hasn't been retried yet
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      // If the 401 came from the refresh or login endpoint itself, don't loop
      if (
        originalRequest.url?.includes("/auth/refresh") ||
        originalRequest.url?.includes("/auth/login") ||
        originalRequest.url?.includes("/auth/signup")
      ) {
        useAuthStore.getState().clearAuth()
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.href = "/login"
        }
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return apiClient(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = useAuthStore.getState().refreshToken

      if (!refreshToken) {
        isRefreshing = false
        useAuthStore.getState().clearAuth()
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.href = "/login"
        }
        return Promise.reject(error)
      }

      try {
        const response = await axios.post<TokenPair>(
          `${API_BASE_URL}/auth/refresh`,
          { refresh_token: refreshToken }
        )

        const newTokens = response.data
        useAuthStore.getState().setTokens(newTokens)

        processQueue(null, newTokens.access_token)
        originalRequest.headers.Authorization = `Bearer ${newTokens.access_token}`
        return apiClient(originalRequest)
      } catch (refreshErr) {
        processQueue(refreshErr as Error, null)
        useAuthStore.getState().clearAuth()
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.href = "/login"
        }
        return Promise.reject(refreshErr)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

/** Minimal shape of an axios error as read by mutation onError handlers. */
export interface ApiErrorLike {
  response?: { data?: { detail?: string } }
  message?: string
}

/** Technical wording that should never reach a person using the dashboard. */
const TECHNICAL = /(network error|timeout of|status code|ECONN|ERR_|axios|undefined|traceback|internal server error|\bnull\b|<html|\bSQL|psycopg|asyncpg|violates|stack)/i

/** Plain-language message for an HTTP status when the server gave nothing readable. */
function messageForStatus(status?: number): string | null {
  if (!status) return null
  if (status === 401) return "Your session has ended. Please sign in again."
  if (status === 402) return "Your wallet balance is too low. Add money and try again."
  if (status === 403) return "You don't have permission to do this. Ask your account owner."
  if (status === 404) return "We couldn't find that. It may have been removed."
  if (status === 409) return "This was changed by someone else. Refresh the page and try again."
  if (status === 413) return "That file is too large."
  if (status === 422) return "Some details look wrong. Please check them and try again."
  if (status === 429) return "Too many tries in a short time. Please wait a minute and try again."
  if (status >= 500) return "Something went wrong on our side. Please try again in a moment."
  return null
}

/** Meta (WhatsApp) answers in developer language; say what to actually check. */
function explainMeta(t: string): string | null {
  const draft = t.match(/^Saved as a draft, but not sent: /)?.[0] ?? ""
  if (/object with id .* (does not exist|cannot be loaded)|unsupported (post|get) request/i.test(t)) {
    return draft + "WhatsApp (Meta) could not find your Business account ID, or your token is not allowed to use it. Open WhatsApp → Connect, and check that the Business account ID is the “WhatsApp Business Account ID” (not the phone number ID) and the token is a permanent one."
  }
  if (/error validating access token|session has expired|access token.*(expired|invalid)|OAuthException/i.test(t)) {
    return draft + "Your WhatsApp token has expired or is wrong. Create a new permanent token in Meta Business Settings and save it again on the WhatsApp page."
  }
  if (/\(#?(10|200|100)\)|permissions? error|requires .* permission/i.test(t) && /meta|graph|whatsapp/i.test(t)) {
    return draft + "Meta refused this because the token is missing the whatsapp_business_management permission. Generate a new token with that permission."
  }
  return null
}

/** Twilio answers in developer language; say what the owner can do about it. */
function explainTwilio(t: string): string | null {
  if (/account .* (is not active|suspended)|status 4 is not active|\b20003\b/i.test(t)) {
    return "Phone calls and SMS are paused because the Twilio account behind them is not active. Sign in at twilio.com to reactivate or upgrade it, or call from an Exotel number instead (Integrations → Exotel → Outgoing calls, then pick that number under “Call from”)."
  }
  if (/\b21608\b|unverified|trial account/i.test(t) && /twilio|to number|verified/i.test(t)) {
    return "Your Twilio trial account can only call numbers you have verified. Verify this number in Twilio, or upgrade the account."
  }
  if (/\b21211\b|not a valid phone number/i.test(t)) {
    return "That phone number does not look right. Include the country code, for example +91 98765 43210."
  }
  return null
}

function readable(text: unknown): string | null {
  if (typeof text !== "string") return null
  const t = text.trim()
  const meta = explainMeta(t)
  if (meta) return meta
  const twilio = explainTwilio(t)
  if (twilio) return twilio
  if (!t || t.length > 300 || TECHNICAL.test(t)) return null
  return t
}

/**
 * Turns any failed request into a sentence a non-technical person can act on.
 * Uses the server's message when it is already readable; otherwise explains
 * by cause (offline, slow, permission, limit, our side).
 */
export function getApiErrorMessage(error: unknown, fallback: string = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    const detail = data?.detail
    let candidate: string | null = null
    if (typeof detail === "string") candidate = readable(detail)
    // Structured errors, e.g. the OAuth endpoints: {"detail": {"code", "message"}}
    else if (detail && typeof detail === "object" && !Array.isArray(detail)) candidate = readable(detail.message)
    else if (Array.isArray(detail)) {
      // Validation errors: say which field, without the technical wording
      const parts = detail
        .map((d) => {
          const field = Array.isArray(d?.loc) ? String(d.loc[d.loc.length - 1] ?? "").replace(/_/g, " ") : ""
          // Pydantic prefixes its own checks with "Value error, ". A full sentence needs no field name.
          const msg = readable(String(d?.msg || d?.message || "").replace(/^Value error,\s*/i, ""))
          return field && msg && !msg.endsWith(".") ? `${field}: ${msg}` : msg
        })
        .filter(Boolean)
      candidate = parts.length ? parts.join(". ") : null
    } else candidate = readable(data?.message)
    if (candidate) return candidate

    const byStatus = messageForStatus(error.response?.status)
    if (byStatus) return byStatus
    if (error.code === "ECONNABORTED" || /timeout/i.test(error.message || "")) {
      return "This is taking longer than usual. Please try again."
    }
    if (!error.response) return "We can't reach the server. Check your internet connection and try again."
    return fallback
  }
  if (error instanceof Error) return readable(error.message) ?? fallback
  return fallback
}
