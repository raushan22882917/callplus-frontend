import { describe, expect, it } from "vitest"
import { RECEPTIONIST_TEMPLATES, buildReceptionist } from "./agent-templates"

const facts = { shopName: "Apna Salon", city: "Jaipur", hours: "10am to 8pm every day", offerings: "Haircut - 300\nFacial - 800", notes: "Parking behind the shop" }

describe("receptionist templates", () => {
  it.each(RECEPTIONIST_TEMPLATES.map((t) => t.id))("%s uses the shop's own facts and leaves no blanks", (id) => {
    const r = buildReceptionist(id, facts)
    expect(r.systemPrompt).toContain("Apna Salon")
    expect(r.systemPrompt).toContain("Jaipur")
    expect(r.systemPrompt).toContain("10am to 8pm every day")
    expect(r.systemPrompt).toContain("Haircut - 300")
    expect(r.systemPrompt).toContain("Parking behind the shop")
    expect(r.greeting).toContain("Apna Salon")
    expect(r.greeting.length).toBeLessThan(200)
    expect(r.systemPrompt).not.toMatch(/undefined|\[\w+\]|\{\w+\}/)
  })

  it("tells the AI to sound human, ask one thing at a time and confirm details back", () => {
    const r = buildReceptionist("salon", facts)
    expect(r.systemPrompt).toMatch(/one question at a time/i)
    expect(r.systemPrompt).toMatch(/repeat the important details back/i)
    expect(r.systemPrompt).toMatch(/never make up prices/i)
  })

  it("does not let the AI promise a confirmation message it cannot send", () => {
    expect(buildReceptionist("salon", facts).systemPrompt).toMatch(/never promise a text message, email or confirmation/i)
  })

  it("keeps a clinic safe: no medical advice, emergencies go to 112", () => {
    const r = buildReceptionist("clinic", facts)
    expect(r.systemPrompt).toMatch(/never give medical advice/i)
    expect(r.systemPrompt).toContain("112")
  })

  it("copes with missing details by offering a callback instead of guessing", () => {
    const r = buildReceptionist("store", { shopName: "", hours: "", offerings: "" })
    expect(r.systemPrompt).toContain("our shop")
    expect(r.systemPrompt).toMatch(/offer a callback/i)
  })

  it("asks for the details a restaurant needs for a table and for takeaway", () => {
    const r = buildReceptionist("restaurant", facts)
    expect(r.systemPrompt).toMatch(/number of people/)
    expect(r.systemPrompt).toMatch(/address/)
  })
})
