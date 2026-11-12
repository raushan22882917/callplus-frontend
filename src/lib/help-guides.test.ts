import { describe, expect, it } from "vitest"
import { guideFor, helpGuides } from "./help-guides"

describe("help guides", () => {
  it("falls back to the parent section", () => {
    expect(guideFor("/crm/leads/123")?.title).toBe("CRM")
    expect(guideFor("/tickets/abc")?.title).toBe("Tickets")
  })
  it("has a guide for the credential pages", () => {
    for (const p of ["/phone-numbers", "/whatsapp", "/payments", "/integrations", "/developers"]) {
      expect(helpGuides[p].credentials?.length).toBeGreaterThan(0)
    }
  })
  it("never puts a secret-looking value in a guide", () => {
    expect(JSON.stringify(helpGuides)).not.toMatch(/AC[0-9a-f]{32}|rzp_(live|test)_[A-Za-z0-9]{10,}|EAAG[A-Za-z0-9]{10,}/)
  })
})
