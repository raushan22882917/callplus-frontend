import type { ApiKey } from "@/lib/types/api"

const DAY = 24 * 60 * 60 * 1000
export const STALE_AFTER_DAYS = 30
export const EXPIRING_WITHIN_DAYS = 14

export type KeyFlag = { id: "expired" | "expiring" | "stale" | "unused"; label: string; tone: "danger" | "warn" | "muted" }

/** What an admin should know about a key at a glance, most serious first. */
export function keyFlags(key: ApiKey, now: number = Date.now()): KeyFlag[] {
  if (key.revoked_at) return []
  const flags: KeyFlag[] = []
  if (key.expires_at) {
    const left = new Date(key.expires_at).getTime() - now
    if (left <= 0) flags.push({ id: "expired", label: "Expired", tone: "danger" })
    else if (left <= EXPIRING_WITHIN_DAYS * DAY) {
      const days = Math.max(1, Math.ceil(left / DAY))
      flags.push({ id: "expiring", label: `Expires in ${days} day${days === 1 ? "" : "s"}`, tone: "warn" })
    }
  }
  const age = now - new Date(key.created_at).getTime()
  if (key.last_used_at) {
    if (now - new Date(key.last_used_at).getTime() > STALE_AFTER_DAYS * DAY)
      flags.push({ id: "stale", label: `Unused for ${STALE_AFTER_DAYS}+ days`, tone: "warn" })
  } else if (age > 7 * DAY) {
    flags.push({ id: "unused", label: "Never used", tone: "muted" })
  }
  return flags
}

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/
const IPV6 = /^[0-9a-f:]+(\/\d{1,3})?$/i

/** Splits "1.2.3.4, 10.0.0.0/8" into entries and returns any that don't look like an IP or range. */
export function parseIps(text: string): { ips: string[]; invalid: string[] } {
  const ips = text.split(/[\s,]+/).filter(Boolean)
  const invalid = ips.filter((ip) => {
    if (IPV4.test(ip)) {
      const [addr, prefix] = ip.split("/")
      return addr.split(".").some((n) => Number(n) > 255) || (prefix !== undefined && Number(prefix) > 32)
    }
    return !(ip.includes(":") && IPV6.test(ip))
  })
  return { ips, invalid }
}
