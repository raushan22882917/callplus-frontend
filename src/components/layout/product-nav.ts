// Calls, WhatsApp and email share one sidebar now. The store below still keeps the last page and the collapsed state.
export const PRODUCT_IDS = ["calls"] as const
export type ProductId = (typeof PRODUCT_IDS)[number]

export const PRODUCTS: { id: ProductId; title: string; detail: string; href: string }[] = [
  { id: "calls", title: "Call center", detail: "Calls, inbox, and the live floor", href: "/dashboard" },
]

const STORAGE_KEY = "callplus.sidebar"

export function homeHref(id: ProductId): string {
  return PRODUCTS.find((p) => p.id === id)?.href ?? "/dashboard"
}

export function isProductId(value: unknown): value is ProductId {
  // A saved "whatsapp" or "email" from before they joined the call center falls back to the call center.
  return value === "calls"
}

/** Which sidebar a page belongs to. Shared pages such as billing return null so the saved choice stays. */
export function productForPath(pathname: string): ProductId | null {
  if (pathname === "/email" || pathname.startsWith("/email/")) return "calls"
  if (pathname === "/whatsapp" || pathname.startsWith("/whatsapp/")) return "calls"
  if (pathname === "/inbox" || pathname === "/campaigns") return "calls"
  if (pathname.startsWith("/campaigns/") || pathname.startsWith("/inbox/")) return null
  const calls = [
    "/dashboard",
    "/calls",
    "/live",
    "/workspace",
    "/channels",
    "/tickets",
    "/guardrails",
    "/insights",
    "/phone-numbers",
    "/telephony",
    "/blocklist",
  ]
  if (calls.some((href) => pathname === href || pathname.startsWith(`${href}/`))) return "calls"
  return null
}

export interface SidebarCache {
  product: ProductId
  last: Record<ProductId, string>
  collapsed: boolean
}

export function defaultSidebarCache(): SidebarCache {
  return {
    product: "calls",
    collapsed: false,
    last: { calls: homeHref("calls") },
  }
}

function safeHref(value: unknown, fallback: string): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : fallback
}

export function parseSidebarCache(raw: string | null): SidebarCache {
  const base = defaultSidebarCache()
  if (!raw) return base
  try {
  const parsed = JSON.parse(raw) as { product?: unknown; collapsed?: unknown; last?: Record<string, unknown> }
    const product = isProductId(parsed.product) ? parsed.product : base.product
    return {
      product,
      collapsed: parsed.collapsed === true,
      last: {
        calls: safeHref(parsed.last?.calls, base.last.calls),
      },
    }
  } catch {
    return base
  }
}

let cache = defaultSidebarCache()
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function persist() {
  if (typeof window === "undefined") return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
}

export function resetSidebarCache() {
  cache = defaultSidebarCache()
  hydrated = false
  emit()
}

let hydrated = false

export function hydrateSidebarCache() {
  if (typeof window === "undefined" || hydrated) return
  hydrated = true
  cache = parseSidebarCache(window.localStorage.getItem(STORAGE_KEY))
  emit()
}

/** Remember this page on its sidebar, and switch to that sidebar. Shared pages leave the choice alone. */
export function noteSidebarLocation(pathname: string, search = "") {
  const product = productForPath(pathname)
  if (!product) return
  const href = search ? `${pathname}?${search.replace(/^\?/, "")}` : pathname
  cache = { product, collapsed: cache.collapsed, last: { ...cache.last, [product]: href } }
  persist()
  emit()
}

export function selectSidebarProduct(id: ProductId): string {
  cache = { ...cache, product: id }
  persist()
  emit()
  return cache.last[id] || homeHref(id)
}

export function sidebarProductSnapshot(): ProductId {
  return cache.product
}

export function sidebarCollapsedSnapshot(): boolean {
  return cache.collapsed
}

export function setSidebarCollapsed(collapsed: boolean) {
  cache = { ...cache, collapsed }
  emit()
  try {
    persist()
  } catch {
    // The menu still collapses for this visit if the browser refuses storage.
  }
}

export function subscribeSidebar(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
