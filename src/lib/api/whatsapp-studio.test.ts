import { describe, expect, it } from "vitest"
import { parseOptInLines } from "./whatsapp-studio"

describe("parseOptInLines", () => {
  it("reads one person per line with an optional name", () => {
    expect(parseOptInLines("+91 98765 43210, Asha\n\n  +91 98111 22233 \n+91 90000 00000;Ravi Kumar\t")).toEqual([
      { phone: "+91 98765 43210", name: "Asha" },
      { phone: "+91 98111 22233", name: null },
      { phone: "+91 90000 00000", name: "Ravi Kumar" },
    ])
  })
  it("ignores blank input and handles Windows line endings", () => {
    expect(parseOptInLines("  \n")).toEqual([])
    expect(parseOptInLines("+911234567\r\n+917654321")).toHaveLength(2)
  })
})
