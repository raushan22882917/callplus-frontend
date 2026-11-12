import type { OAuthProviderKey } from "@/lib/api/oauth"

/** The one list of everything a workspace can connect, grouped the way people think about it. */
export type HubCategory = "phone" | "ai" | "messaging" | "email" | "crm" | "commerce" | "developers"
/**
 * connected: the provider accepted it just now. attention: the provider refused it, or it needs signing in again.
 * unverified: saved, but we could not check it right now. checking: asking. included: part of the plan, not your own
 * account. available / unavailable: nothing connected yet (unavailable = not switched on for this platform).
 */
export type HubStatus = "connected" | "attention" | "unverified" | "checking" | "included" | "available" | "unavailable"

export const HUB_CATEGORIES: { id: HubCategory; label: string; blurb: string }[] = [
  { id: "phone", label: "Phone lines", blurb: "Numbers your AI agents answer and call from." },
  { id: "ai", label: "AI and speech", blurb: "Who hears the caller, who speaks, and who writes the replies." },
  { id: "messaging", label: "Messaging and alerts", blurb: "Where customers write to you, and where your team hears about it." },
  { id: "email", label: "Email and calendar", blurb: "Send mail from your own address and keep appointments in your calendar." },
  { id: "crm", label: "CRM", blurb: "Send new leads to the tool your sales team already uses." },
  { id: "commerce", label: "Shops", blurb: "Let agents answer questions about orders." },
  { id: "developers", label: "Developers", blurb: "Anything else: build your own connection." },
]

/** Which group each sign-in (OAuth) provider belongs to. */
export const OAUTH_CATEGORY: Record<OAuthProviderKey, HubCategory> = {
  google: "email",
  gmail: "email",
  microsoft: "email",
  salesforce: "crm",
  hubspot: "crm",
  zoho: "crm",
  slack: "messaging",
  shopify: "commerce",
}

export interface HubEntry {
  /** "twilio", "whatsapp", "oauth:google" ... */
  id: string
  name: string
  category: HubCategory
  summary: string
  keywords: string[]
  status: HubStatus
}

export const STATUS_LABEL: Record<HubStatus, string> = {
  connected: "Connected",
  attention: "Needs attention",
  unverified: "Saved, not verified",
  checking: "Checking...",
  included: "Included in your plan",
  available: "Not connected",
  unavailable: "Not available yet",
}

export interface HubFilter {
  query: string
  category: HubCategory | "all"
  status: "all" | "connected" | "attention" | "available"
}

const norm = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim()

/** Search by name, what it does or a keyword; narrow by group and by state. "Not connected" includes the ones not yet offered. */
export function filterEntries(entries: HubEntry[], filter: HubFilter): HubEntry[] {
  const words = norm(filter.query).split(" ").filter(Boolean)
  return entries.filter((e) => {
    if (filter.category !== "all" && e.category !== filter.category) return false
    if (filter.status === "connected" && e.status !== "connected") return false
    if (filter.status === "attention" && e.status !== "attention" && e.status !== "unverified") return false
    if (filter.status === "available" && e.status !== "available" && e.status !== "unavailable") return false
    if (!words.length) return true
    const haystack = norm([e.name, e.summary, e.category, ...e.keywords].join(" "))
    return words.every((w) => haystack.includes(w))
  })
}

/** "Connected" counts only what a provider confirmed. Saved-but-unchecked ones count as needing a look. */
export function countByStatus(entries: HubEntry[]) {
  return {
    connected: entries.filter((e) => e.status === "connected").length,
    attention: entries.filter((e) => e.status === "attention" || e.status === "unverified").length,
    available: entries.filter((e) => e.status === "available" || e.status === "unavailable").length,
    total: entries.length,
  }
}

/** Entries grouped in the order of HUB_CATEGORIES, leaving out groups with nothing to show. */
/** Turns what is saved plus what the provider said into one honest status. `saved` = details are on file. */
export function verifiedStatus(saved: boolean, loading: boolean, result?: { state: "working" | "failed" | "unknown" }): HubStatus {
  if (!saved) return "available"
  if (result?.state === "working") return "connected"
  if (result?.state === "failed") return "attention"
  if (loading && !result) return "checking"
  return "unverified"
}

export function groupEntries(entries: HubEntry[]) {
  return HUB_CATEGORIES.map((c) => ({ ...c, entries: entries.filter((e) => e.category === c.id) })).filter((g) => g.entries.length > 0)
}
