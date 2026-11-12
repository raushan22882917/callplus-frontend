import { describe, expect, it } from "vitest"
import { blanksLeft, previewText, STARTER_CATEGORIES, STARTER_TEMPLATES } from "@/lib/email-starters"

describe("starter templates", () => {
  it("each one is complete, short, and only uses blanks the sender fills in per person", () => {
    const ids = new Set<string>()
    for (const t of STARTER_TEMPLATES) {
      expect(ids.has(t.id)).toBe(false)
      ids.add(t.id)
      expect(t.name.length).toBeGreaterThan(3)
      expect(t.subject.length).toBeLessThanOrEqual(60)
      expect(t.body.split(/\s+/).length).toBeLessThan(120)
      const tokens = (`${t.subject} ${t.body}`.match(/\{\{\s*(\w+)\s*\}\}/g) ?? []).map((x) => x.replace(/[{}\s]/g, ""))
      for (const token of tokens) expect(["name", "first_name", "email", "phone"]).toContain(token)
      expect(`${t.subject} ${t.body}`).not.toMatch(/\b(free|winner|guaranteed|act now|urgent)\b/i)
    }
  })

  it("never states a price, a date or a promise: those are blanks for the owner", () => {
    for (const t of STARTER_TEMPLATES) expect(t.body).not.toMatch(/[₹$]\s?\d|\d+\s?%|\b\d{1,2}(st|nd|rd|th)\b/)
    expect(blanksLeft(STARTER_TEMPLATES.find((t) => t.id === "new-offer")!.body)).toEqual(["[describe the offer]", "[end date]", "[link]"])
  })

  it("lists every category once, after All", () => {
    expect(STARTER_CATEGORIES[0]).toBe("All")
    expect(new Set(STARTER_CATEGORIES).size).toBe(STARTER_CATEGORIES.length)
    for (const t of STARTER_TEMPLATES) expect(STARTER_CATEGORIES).toContain(t.category)
  })

  it("previews with a sample person and finds blanks only once each", () => {
    expect(previewText("Hi {{first_name}} / {{name}} / {{email}}")).toBe("Hi Priya / Priya Sharma / priya@example.com")
    expect(blanksLeft("[aa] and [aa] and [bb]")).toEqual(["[aa]", "[bb]"])
    expect(blanksLeft("no blanks, [x]")).toEqual([])
  })
})
