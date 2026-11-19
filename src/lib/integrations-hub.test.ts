import { describe, expect, it } from "vitest"
import { countByStatus, filterEntries, groupEntries, verifiedStatus, type HubEntry } from "./integrations-hub"

const e = (over: Partial<HubEntry>): HubEntry => ({ id: "x", name: "X", category: "email", summary: "", keywords: [], status: "available", ...over })
const entries: HubEntry[] = [
  e({ id: "whatsapp", name: "WhatsApp Business", category: "messaging", summary: "Official WhatsApp numbers", keywords: ["meta", "facebook"], status: "connected" }),
  e({ id: "oauth:google", name: "Google Calendar", category: "email", summary: "Sync appointments", keywords: ["sign in"], status: "available" }),
  e({ id: "oauth:slack", name: "Slack", category: "messaging", summary: "Alerts in a channel", status: "unavailable" }),
  e({ id: "exotel", name: "Exotel (India)", category: "phone", summary: "Indian +91 numbers", keywords: ["voice", "carrier"], status: "attention" }),
  e({ id: "sarvam", name: "Sarvam AI", category: "ai", summary: "Indian-language speech", keywords: ["hindi"], status: "connected" }),
]
const all = { query: "", category: "all", status: "all" } as const

describe("filterEntries", () => {
  it("returns everything with no filter", () => {
    expect(filterEntries(entries, all)).toHaveLength(5)
  })
  it("finds by name, by what it does, and by a keyword", () => {
    expect(filterEntries(entries, { ...all, query: "calendar" }).map((x) => x.id)).toEqual(["oauth:google"])
    expect(filterEntries(entries, { ...all, query: "appointments" }).map((x) => x.id)).toEqual(["oauth:google"])
    expect(filterEntries(entries, { ...all, query: "hindi" }).map((x) => x.id)).toEqual(["sarvam"])
    expect(filterEntries(entries, { ...all, query: "facebook" }).map((x) => x.id)).toEqual(["whatsapp"])
  })
  it("needs every word to match, ignores case and punctuation", () => {
    expect(filterEntries(entries, { ...all, query: "  WHATSAPP, meta " }).map((x) => x.id)).toEqual(["whatsapp"])
    expect(filterEntries(entries, { ...all, query: "whatsapp slack" })).toHaveLength(0)
  })
  it("narrows by group and by state", () => {
    expect(filterEntries(entries, { ...all, category: "messaging" }).map((x) => x.id)).toEqual(["whatsapp", "oauth:slack"])
    expect(filterEntries(entries, { ...all, status: "connected" }).map((x) => x.id)).toEqual(["whatsapp", "sarvam"])
    expect(filterEntries(entries, { ...all, status: "attention" }).map((x) => x.id)).toEqual(["exotel"])
    // "not connected" includes what the platform does not offer yet, so nothing is hidden from the person looking
    expect(filterEntries(entries, { ...all, status: "available" }).map((x) => x.id)).toEqual(["oauth:google", "oauth:slack"])
  })
  it("combines filters", () => {
    expect(filterEntries(entries, { query: "slack", category: "messaging", status: "available" })).toHaveLength(1)
    expect(filterEntries(entries, { query: "slack", category: "phone", status: "all" })).toHaveLength(0)
  })
})

describe("counts and groups", () => {
  it("counts each state", () => {
    expect(countByStatus(entries)).toEqual({ connected: 2, attention: 1, available: 2, total: 5 })
  })
  it("groups in the page's order and drops empty groups", () => {
    expect(groupEntries(entries).map((g) => [g.id, g.entries.length])).toEqual([["phone", 1], ["ai", 1], ["messaging", 2], ["email", 1]])
  })
})

describe("verifiedStatus", () => {
  it("is Connected only when the provider said working", () => {
    expect(verifiedStatus(true, false, { state: "working" })).toBe("connected")
    expect(verifiedStatus(true, false, { state: "failed" })).toBe("attention")
    expect(verifiedStatus(true, false, { state: "unknown" })).toBe("unverified")
    expect(verifiedStatus(true, false, undefined)).toBe("unverified")
  })
  it("says Checking only while a check is running, and nothing is connected that is not saved", () => {
    expect(verifiedStatus(true, true, undefined)).toBe("checking")
    expect(verifiedStatus(false, true, { state: "working" })).toBe("available")
    expect(verifiedStatus(false, false, undefined)).toBe("available")
  })
  it("counts saved-but-unverified as needing a look, not as connected", () => {
    const e = (status: HubEntry["status"]): HubEntry => ({ id: status, name: status, category: "phone", summary: "", keywords: [], status })
    const entries = [e("connected"), e("unverified"), e("attention"), e("checking"), e("included"), e("available"), e("unavailable")]
    expect(countByStatus(entries)).toEqual({ connected: 1, attention: 2, available: 2, total: 7 })
    expect(filterEntries(entries, { query: "", category: "all", status: "attention" }).map((x) => x.id)).toEqual(["unverified", "attention"])
  })
})
