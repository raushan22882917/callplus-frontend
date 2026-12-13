import { describe, expect, it } from "vitest"
import { AGENT_TEMPLATES } from "./agent-gallery"
import { MAX_FACTS_CHARS, factsOutline, quickStartPlan, searchTemplates, uniqueAgentName } from "./quick-start"

const dental = AGENT_TEMPLATES.find((t) => t.id === "dental-clinic")!

describe("quickStartPlan", () => {
  it("builds a draft agent, the industry and a knowledge document from the facts", () => {
    const plan = quickStartPlan({ template: dental, business: "  Smile Dental ", facts: " Open 9 to 6, fee Rs 500 ", existingAgentNames: [] })
    expect(plan.agent.status).toBe("draft")
    expect(plan.agent.name).toBe(dental.agentName)
    expect(plan.agent.system_prompt).toContain("Smile Dental")
    expect(plan.agent.greeting).toContain("Smile Dental")
    expect(plan.industry).toBe(dental.label)
    expect(plan.knowledge).toEqual({ title: "About Smile Dental", content: "Smile Dental\n\nOpen 9 to 6, fee Rs 500" })
  })

  it("makes no knowledge document when no facts were typed", () => {
    expect(quickStartPlan({ template: dental, business: "Smile", facts: "  \n ", existingAgentNames: [] }).knowledge).toBeNull()
  })

  it("caps the facts and keeps the agent name unique", () => {
    const plan = quickStartPlan({
      template: dental, business: "Smile", facts: "x".repeat(MAX_FACTS_CHARS + 500), existingAgentNames: [dental.agentName],
    })
    expect(plan.knowledge!.content.length).toBeLessThan(MAX_FACTS_CHARS + 50)
    expect(plan.agent.name).toBe(`${dental.agentName} 2`)
  })
})

describe("uniqueAgentName", () => {
  it("ignores case and counts up", () => {
    expect(uniqueAgentName("Riya", ["riya", "Riya 2"])).toBe("Riya 3")
    expect(uniqueAgentName("Riya", ["Someone"])).toBe("Riya")
  })
})

describe("searchTemplates", () => {
  it("finds by what the agent does and returns all for an empty search", () => {
    expect(searchTemplates("dental").map((t) => t.id)).toContain("dental-clinic")
    expect(searchTemplates("zzzz-nothing")).toEqual([])
    expect(searchTemplates("  ")).toEqual(AGENT_TEMPLATES)
  })

  it("every template can be turned into a plan and has something to teach", () => {
    for (const t of AGENT_TEMPLATES) {
      const plan = quickStartPlan({ template: t, business: "Acme", facts: "x", existingAgentNames: [] })
      expect(plan.agent.system_prompt.length).toBeGreaterThan(200)
      expect(factsOutline(t).length).toBeGreaterThan(0)
    }
  })
})
