import { describe, expect, it } from "vitest"
import { TIERS } from "./plans"
import { ANSWERS, getAnswer, llmsText } from "./answers"

const BANNED = ["#1", "number one", "ISO 27001", "sub-100", "TRAI compliant", "TRAI-compliant", "we sell Indian"]

describe("public answers", () => {
  it("has one page per question, and every related link exists", () => {
    const slugs = ANSWERS.map((a) => a.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const answer of ANSWERS) {
      expect(answer.direct.length).toBeGreaterThan(40)
      expect(answer.description.length).toBeLessThan(180)
      for (const slug of answer.related) expect(getAnswer(slug)?.slug).toBe(slug)
      const blob = `${answer.direct} ${answer.sections.map((s) => s.paragraphs.join(" ")).join(" ")}`
      for (const phrase of BANNED) expect(blob.toLowerCase()).not.toContain(phrase.toLowerCase())
    }
  })

  it("quotes the real starter price and the real language split", () => {
    const price = getAnswer("callplus-pricing")
    const starter = TIERS.find((t) => t.name === "Starter")
    expect(price?.direct).toContain("2,999")
    expect(starter?.monthly).toBe(2999)
    expect(getAnswer("hindi-ai-voice-agent")?.direct).toContain("Hindi")
    expect(getAnswer("hindi-ai-voice-agent")?.direct).toContain("Urdu")
    // Both ways to get a number: request one from CallPlus, or connect your own Exotel account.
    expect(getAnswer("connect-your-own-number")?.direct).toContain("Request a number")
    expect(getAnswer("connect-your-own-number")?.direct).toContain("your own Exotel account")
  })

  it("gives answer engines the official site and every answer", () => {
    const card = llmsText(false)
    expect(card).toContain("https://callplus.autobot360.com")
    expect(card).toContain("not callplus.in")
    for (const answer of ANSWERS) expect(card).toContain(`/answers/${answer.slug}`)
    expect(llmsText(true).length).toBeGreaterThan(card.length)
  })
})
