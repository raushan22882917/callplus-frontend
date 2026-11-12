import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { TabStrip } from "./tabs"

describe("TabStrip", () => {
  it("draws page tabs as links and marks the current page", () => {
    render(
      <TabStrip
        label="Sections"
        active="b"
        items={[
          { id: "a", label: "First", href: "/first" },
          { id: "b", label: "Second", href: "/second" },
        ]}
      />,
    )
    expect(screen.getByRole("navigation", { name: "Sections" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Second" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "Second" })).toHaveAttribute("data-state", "active")
    expect(screen.getByRole("link", { name: "First" })).not.toHaveAttribute("aria-current")
    expect(screen.getByRole("link", { name: "First" })).toHaveAttribute("href", "/first")
  })

  it("draws state tabs as buttons and reports the one picked", async () => {
    const onSelect = vi.fn()
    render(
      <TabStrip
        label="Views"
        active="keys"
        onSelect={onSelect}
        items={[
          { id: "keys", label: "API keys" },
          { id: "usage", label: "Usage" },
        ]}
      />,
    )
    expect(screen.getByRole("button", { name: "API keys" })).toHaveAttribute("aria-pressed", "true")
    await userEvent.click(screen.getByRole("button", { name: "Usage" }))
    expect(onSelect).toHaveBeenCalledWith("usage")
  })

  it("shows no tab as current when the page is not one of them", () => {
    render(<TabStrip label="Sections" active="" items={[{ id: "a", label: "First", href: "/first" }]} />)
    expect(screen.getByRole("link", { name: "First" })).not.toHaveAttribute("aria-current")
  })
})
