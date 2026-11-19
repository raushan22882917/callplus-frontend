import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { LanguageField } from "./language-field"

describe("LanguageField", () => {
  it("offers Indian languages only", () => {
    render(<LanguageField id="lang" value="hi-IN" onChange={() => {}} />)
    const values = Array.from(screen.getByLabelText("Language").querySelectorAll("option")).map((o) => o.getAttribute("value"))
    expect(values).toContain("hi-IN")
    expect(values.every((v) => v?.endsWith("-IN"))).toBe(true)
  })

  it("still opens an agent saved with a language outside India, and asks for an Indian one", () => {
    render(<LanguageField id="lang" value="fr" onChange={() => {}} />)
    expect(screen.getByLabelText("Language")).toHaveValue("fr")
    expect(screen.getByText("CallPlus speaks Indian languages only. Choose one from the list.")).toBeInTheDocument()
  })
})
