import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { FormFieldsBuilder } from "./form-fields-builder"
import {
  DEFAULT_DESIGN,
  FORM_PRESETS,
  cleanField,
  classicFields,
  designFromConfig,
  designToConfig,
  effectiveFields,
  fieldProblems,
  formReport,
  newField,
  parseOrigins,
  previewConfig,
  slugKey,
  timeAgo,
  type FormField,
} from "./widget-design"

describe("keys", () => {
  it("turns a question into a tidy key and keeps keys unique", () => {
    expect(slugKey("Company size", [])).toBe("company_size")
    expect(slugKey("  What's your budget?? ", [])).toBe("what_s_your_budget")
    expect(slugKey("Company size", ["company_size"])).toBe("company_size_2")
    expect(slugKey("Company size", ["company_size", "company_size_2"])).toBe("company_size_3")
    expect(slugKey("123 things", [])).toMatch(/^[a-z]/)
    expect(slugKey("", [])).toBe("field")
    expect(slugKey("!!!", [])).toMatch(/^[a-z][a-z0-9_]*$/)
    expect(slugKey("x".repeat(80), []).length).toBeLessThanOrEqual(32)
  })
})

describe("the classic form", () => {
  it("is what visitors see until the business designs its own, and matches the server", () => {
    expect(classicFields(DEFAULT_DESIGN).map((f) => f.key)).toEqual(["name", "phone", "email", "interest"])
    expect(classicFields({ ...DEFAULT_DESIGN, require_phone: true }).find((f) => f.key === "phone")?.required).toBe(true)
    expect(classicFields({ ...DEFAULT_DESIGN, show_email: false, show_message: false }).map((f) => f.key)).toEqual(["name", "phone"])
    expect(classicFields(DEFAULT_DESIGN)[1].label).toBe("Phone number (or email below)")
    expect(classicFields({ ...DEFAULT_DESIGN, show_email: false })[1].label).toBe("Phone number")
    expect(effectiveFields(DEFAULT_DESIGN).map((f) => f.key)).toEqual(["name", "phone", "email", "interest"])
  })

  it("is replaced by the business's own questions once it has some", () => {
    const own = [newField({ key: "q", label: "Question" })]
    expect(effectiveFields({ ...DEFAULT_DESIGN, form_fields: own }).map((f) => f.key)).toEqual(["q"])
    // an unfinished question (no label) is not shown to visitors
    expect(effectiveFields({ ...DEFAULT_DESIGN, form_fields: [newField({ key: "q", label: "" })] }).map((f) => f.key)).toEqual(["name", "phone", "email", "interest"])
  })

  it("is what the preview shows, with the questions in it", () => {
    const own = [newField({ key: "q", label: "Question" })]
    expect((previewConfig({ ...DEFAULT_DESIGN, form_fields: own }, "Salon") as { fields: FormField[] }).fields.map((f) => f.key)).toEqual(["q"])
  })
})

describe("saving questions", () => {
  it("round-trips through the saved settings", () => {
    const fields = FORM_PRESETS.find((p) => p.id === "enquiry")!.fields
    const saved = designToConfig({ ...DEFAULT_DESIGN, form_fields: fields })
    expect(designFromConfig(saved).form_fields).toEqual(fields.map(cleanField))
  })

  it("keeps choices only for dropdowns and trims everything", () => {
    const cleaned = cleanField(newField({ key: " k ", label: "  Pick  ", type: "select", options: [" a ", "b", "a", ""], placeholder: " Choose " }))
    expect(cleaned).toMatchObject({ key: "k", label: "Pick", options: ["a", "b"], placeholder: "Choose" })
    expect(cleanField(newField({ key: "t", label: "Text", options: ["x", "y"], type: "text" })).options).toEqual([])
    expect(cleanField(newField({ key: "c", label: "Tick", type: "checkbox", placeholder: "nope" })).placeholder).toBe("")
  })

  it("ignores junk in saved settings instead of crashing", () => {
    const d = designFromConfig({ form_fields: [null, 7, { label: 5, type: "weird", maps_to: "company" }, { key: "ok", label: "Fine", type: "date", options: [1, "a"] }] })
    expect(d.form_fields).toHaveLength(2)
    expect(d.form_fields[0]).toMatchObject({ type: "text", maps_to: "", label: "" })
    expect(d.form_fields[1]).toMatchObject({ key: "ok", type: "date", options: ["a"] })
    expect(designFromConfig({ form_fields: "nope" }).form_fields).toEqual([])
  })
})

describe("checking questions", () => {
  const ok = newField({ key: "name", label: "Name", maps_to: "name" })

  it("accepts a good question", () => {
    expect(fieldProblems(ok, [ok])).toEqual([])
  })

  it("refuses what the server would refuse", () => {
    expect(fieldProblems(newField({ key: "a", label: "" }), [])).toContain("Give it a label.")
    expect(fieldProblems(newField({ key: "a", label: "x".repeat(81) }), []).join()).toMatch(/under 80/)
    expect(fieldProblems(newField({ key: "A b", label: "L" }), []).join()).toMatch(/key must start/)
    const a = newField({ key: "same", label: "A" })
    const b = newField({ key: "same", label: "B" })
    expect(fieldProblems(a, [a, b]).join()).toMatch(/already uses this key/)
    expect(fieldProblems(newField({ key: "s", label: "Pick", type: "select", options: ["one"] }), []).join()).toMatch(/at least two/)
    expect(fieldProblems(newField({ key: "s", label: "Pick", type: "select", options: ["a", "b"] }), [])).toEqual([])
    expect(fieldProblems(newField({ key: "s", label: "Pick", type: "select", options: ["a", "a"] }), []).join()).toMatch(/at least two/)
    expect(fieldProblems(newField({ key: "s", label: "Pick", type: "select", options: ["a", "b".repeat(61)] }), []).join()).toMatch(/under 60/)
    expect(fieldProblems(newField({ key: "n", label: "N", type: "number", maps_to: "phone" }), []).join()).toMatch(/phone question must be/)
    const n1 = newField({ key: "n1", label: "N1", maps_to: "name" })
    const n2 = newField({ key: "n2", label: "N2", maps_to: "name" })
    expect(fieldProblems(n1, [n1, n2]).join()).toMatch(/Only one question can be the visitor's name/)
  })

  it("blocks saving on problems, but only warns about missing contact questions", () => {
    expect(formReport([]).blocking).toBe(false)
    expect(formReport([]).warnings).toEqual([])
    const noContact = formReport([newField({ key: "q", label: "Question" })])
    expect(noContact.blocking).toBe(false)
    expect(noContact.warnings.join()).toMatch(/phone number or email/)
    expect(formReport([newField({ key: "q", label: "" })]).blocking).toBe(true)
    const full = FORM_PRESETS.find((p) => p.id === "contact")!.fields
    expect(formReport(full)).toMatchObject({ blocking: false, warnings: [] })
    expect(formReport(Array.from({ length: 13 }, (_, i) => newField({ key: `f${i}`, label: `F${i}` }))).blocking).toBe(true)
  })

  it("every ready-made template is valid", () => {
    for (const preset of FORM_PRESETS) expect(formReport(preset.fields).blocking, preset.id).toBe(false)
  })
})

describe("websites and times", () => {
  it("finds addresses that would lock the site out", () => {
    expect(parseOrigins("https://a.com/\nhttp://b.org").origins).toEqual(["https://a.com", "http://b.org"])
    expect(parseOrigins("a.com\nhttps://ok.com").invalid).toEqual(["a.com"])
    expect(parseOrigins("https://a.com/page").invalid).toEqual(["https://a.com/page"])
    expect(parseOrigins("javascript:alert(1)").invalid).toHaveLength(1)
    expect(parseOrigins("").origins).toEqual([])
  })

  it("says how long ago", () => {
    const now = Date.parse("2026-10-20T12:00:00Z")
    expect(timeAgo("2026-10-20T11:59:50Z", now)).toBe("just now")
    expect(timeAgo("2026-10-20T11:58:00Z", now)).toBe("2 minutes ago")
    expect(timeAgo("2026-10-20T11:59:00Z", now)).toBe("1 minute ago")
    expect(timeAgo("2026-10-20T09:00:00Z", now)).toBe("3 hours ago")
    expect(timeAgo("2026-10-15T12:00:00Z", now)).toBe("5 days ago")
    expect(timeAgo("garbage", now)).toBe("")
  })
})

function Harness({ initial = [] as FormField[], onChange }: { initial?: FormField[]; onChange?: (f: FormField[]) => void }) {
  const [fields, setFields] = useState(initial)
  return (
    <FormFieldsBuilder
      fields={fields}
      onChange={(f) => {
        setFields(f)
        onChange?.(f)
      }}
    />
  )
}

describe("FormFieldsBuilder", () => {
  it("offers templates when there are no questions, and starts from the one chosen", async () => {
    const user = userEvent.setup()
    const seen: FormField[][] = []
    render(<Harness onChange={(f) => seen.push(f)} />)
    expect(screen.getByText("Contact basics")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /Enquiry/ }))
    expect(seen.at(-1)?.map((f) => f.key)).toEqual(["name", "phone", "service", "message"])
    expect(screen.getByRole("list", { name: "Questions" })).toBeInTheDocument()
    expect(screen.getByText("4/12 questions")).toBeInTheDocument()
  })

  it("starts blank and opens the first new question for editing", async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole("button", { name: /Start blank/ }))
    expect(screen.getByLabelText("Question")).toBeInTheDocument()
  })

  it("makes the key from the label while a question is new, then leaves it alone", async () => {
    const user = userEvent.setup()
    const seen: FormField[][] = []
    render(<Harness onChange={(f) => seen.push(f)} />)
    await user.click(screen.getByRole("button", { name: /Start blank/ }))
    await user.type(screen.getByLabelText("Question"), "Company size")
    expect(seen.at(-1)?.[0]).toMatchObject({ label: "Company size", key: "company_size" })
    expect(screen.getByText("company_size")).toBeInTheDocument()
  })

  it("never rewrites the key of a question that was saved earlier", async () => {
    const user = userEvent.setup()
    const seen: FormField[][] = []
    render(<Harness initial={[newField({ key: "budget", label: "Budget" })]} onChange={(f) => seen.push(f)} />)
    await user.click(screen.getByRole("button", { name: /^Budget/ }))
    await user.type(screen.getByLabelText("Question"), " range")
    expect(seen.at(-1)?.[0]).toMatchObject({ label: "Budget range", key: "budget" })
  })

  it("adds choices for a dropdown and drops them when the type changes", async () => {
    const user = userEvent.setup()
    const seen: FormField[][] = []
    render(<Harness initial={[newField({ key: "q", label: "Q" })]} onChange={(f) => seen.push(f)} />)
    await user.click(screen.getByRole("button", { name: /^Q/ }))
    await user.selectOptions(screen.getByLabelText("Answer type"), "select")
    expect(screen.getByLabelText("Choices")).toBeInTheDocument()
    await user.type(screen.getByLabelText("Choices"), "Red{enter}Blue")
    expect(seen.at(-1)?.[0].options).toEqual(["Red", "Blue"])
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText("Answer type"), "text")
    expect(screen.queryByLabelText("Choices")).not.toBeInTheDocument()
  })

  it("only offers the 'this answer is' choices that fit, and each only once", async () => {
    const user = userEvent.setup()
    render(<Harness initial={[newField({ key: "n", label: "Name", maps_to: "name" }), newField({ key: "q", label: "Other" })]} />)
    await user.click(screen.getByRole("button", { name: /^Other/ }))
    const select = screen.getByLabelText("This answer is…")
    expect(within(select).getByRole("option", { name: /Their name \(already used\)/ })).toBeDisabled()
    expect(within(select).getByRole("option", { name: /Their phone number \(needs a phone number answer\)/ })).toBeDisabled()
    await user.selectOptions(screen.getByLabelText("Answer type"), "phone")
    expect(within(select).getByRole("option", { name: "Their phone number" })).toBeEnabled()
  })

  it("resets 'this answer is' when the type no longer fits", async () => {
    const user = userEvent.setup()
    const seen: FormField[][] = []
    render(<Harness initial={[newField({ key: "p", label: "Phone", type: "phone", maps_to: "phone" })]} onChange={(f) => seen.push(f)} />)
    await user.click(screen.getByRole("button", { name: /^Phone/ }))
    await user.selectOptions(screen.getByLabelText("Answer type"), "number")
    expect(seen.at(-1)?.[0]).toMatchObject({ type: "number", maps_to: "" })
  })

  it("reorders and removes questions", async () => {
    const user = userEvent.setup()
    const seen: FormField[][] = []
    render(<Harness initial={[newField({ key: "a", label: "Alpha" }), newField({ key: "b", label: "Beta" }), newField({ key: "c", label: "Gamma" })]} onChange={(f) => seen.push(f)} />)
    expect(screen.getByRole("button", { name: "Move “Alpha” up" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Move “Gamma” down" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Move “Beta” up" }))
    expect(seen.at(-1)?.map((f) => f.key)).toEqual(["b", "a", "c"])
    await user.click(screen.getByRole("button", { name: "Remove “Alpha”" }))
    expect(seen.at(-1)?.map((f) => f.key)).toEqual(["b", "c"])
  })

  it("shows what is wrong right on the question, and warns about missing contact questions", () => {
    render(<Harness initial={[newField({ key: "q", label: "" })]} />)
    expect(screen.getByRole("alert")).toHaveTextContent("Give it a label.")
    expect(screen.getByLabelText("Suggestions")).toHaveTextContent(/phone number or email/)
  })

  it("stops at twelve questions", async () => {
    render(<Harness initial={Array.from({ length: 12 }, (_, i) => newField({ key: `f${i}`, label: `Q${i}` }))} />)
    expect(screen.getByRole("button", { name: /Add a question/ })).toBeDisabled()
    expect(screen.getByText("12/12 questions")).toBeInTheDocument()
  })

  it("asks before replacing existing questions with a template", async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true)
    const seen: FormField[][] = []
    render(<Harness initial={[newField({ key: "a", label: "Mine" })]} onChange={(f) => seen.push(f)} />)
    await user.selectOptions(screen.getByLabelText("Start from a template"), "contact")
    expect(seen).toHaveLength(0)
    await user.selectOptions(screen.getByLabelText("Start from a template"), "contact")
    expect(seen.at(-1)?.map((f) => f.key)).toEqual(["name", "phone", "email"])
    confirmSpy.mockRestore()
  })

  it("can be read but not changed when switched off", () => {
    render(<FormFieldsBuilder fields={[newField({ key: "a", label: "Alpha" })]} onChange={() => {}} disabled />)
    expect(screen.getByRole("button", { name: /Add a question/ })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Remove “Alpha”" })).toBeDisabled()
  })
})
