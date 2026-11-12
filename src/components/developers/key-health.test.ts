import { describe, expect, it } from "vitest"
import type { ApiKey } from "@/lib/types/api"
import { keyFlags, parseIps } from "./key-health"

const NOW = new Date("2026-10-20T12:00:00Z").getTime()
const day = (n: number) => new Date(NOW + n * 86_400_000).toISOString()

const key = (over: Partial<ApiKey> = {}): ApiKey => ({
  id: "k1",
  name: "ci",
  prefix: "ak_live_ab12",
  mode: "live",
  scopes: ["calls:read"],
  allowed_ips: [],
  last_used_at: day(-1),
  expires_at: null,
  revoked_at: null,
  created_at: day(-100),
  ...over,
})

describe("keyFlags", () => {
  it("has nothing to say about a healthy key", () => {
    expect(keyFlags(key(), NOW)).toEqual([])
  })

  it("warns when a key expires within two weeks, counting days up", () => {
    expect(keyFlags(key({ expires_at: day(5.2) }), NOW).map((f) => f.label)).toEqual(["Expires in 6 days"])
    expect(keyFlags(key({ expires_at: day(0.2) }), NOW).map((f) => f.label)).toEqual(["Expires in 1 day"])
    expect(keyFlags(key({ expires_at: day(15) }), NOW)).toEqual([])
  })

  it("flags an expired key as the most serious thing", () => {
    const [flag] = keyFlags(key({ expires_at: day(-1) }), NOW)
    expect(flag).toMatchObject({ id: "expired", tone: "danger" })
  })

  it("flags keys nobody has used for a month, and old keys never used at all", () => {
    expect(keyFlags(key({ last_used_at: day(-31) }), NOW).map((f) => f.id)).toEqual(["stale"])
    expect(keyFlags(key({ last_used_at: day(-29) }), NOW)).toEqual([])
    expect(keyFlags(key({ last_used_at: null, created_at: day(-8) }), NOW).map((f) => f.id)).toEqual(["unused"])
    expect(keyFlags(key({ last_used_at: null, created_at: day(-2) }), NOW)).toEqual([])
  })

  it("can show an expiry and staleness together", () => {
    const ids = keyFlags(key({ expires_at: day(3), last_used_at: day(-60) }), NOW).map((f) => f.id)
    expect(ids).toEqual(["expiring", "stale"])
  })

  it("says nothing about a revoked key", () => {
    expect(keyFlags(key({ revoked_at: day(-1), expires_at: day(-5), last_used_at: null }), NOW)).toEqual([])
  })
})

describe("parseIps", () => {
  it("splits on commas and spaces", () => {
    expect(parseIps("1.2.3.4, 10.0.0.0/8  203.0.113.7")).toEqual({ ips: ["1.2.3.4", "10.0.0.0/8", "203.0.113.7"], invalid: [] })
    expect(parseIps("")).toEqual({ ips: [], invalid: [] })
  })

  it("accepts IPv6", () => {
    expect(parseIps("2001:db8::/32, ::1").invalid).toEqual([])
  })

  it("reports what isn't an address or range", () => {
    expect(parseIps("999.1.1.1").invalid).toEqual(["999.1.1.1"])
    expect(parseIps("10.0.0.0/33").invalid).toEqual(["10.0.0.0/33"])
    expect(parseIps("hello, 1.2.3.4").invalid).toEqual(["hello"])
    expect(parseIps("1.2.3").invalid).toEqual(["1.2.3"])
  })
})
