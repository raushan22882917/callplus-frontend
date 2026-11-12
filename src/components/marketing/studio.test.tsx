import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { DayBars, MonthBoard, PersonList } from "./studio"

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}))

describe("marketing studio", () => {
  it("says when a chart has no activity", () => {
    render(<DayBars title="Messages, last 30 days" rows={[{ day: "2026-11-11", values: [0, 0] }]} series={[{ label: "Sent", bar: "bg-primary" }, { label: "Replies", bar: "bg-stone-400" }]} />)
    expect(screen.getByText("Nothing in the last 30 days.")).toBeInTheDocument()
    expect(screen.getByText("Sent")).toBeInTheDocument()
    expect(screen.getByText("Replies")).toBeInTheDocument()
  })

  it("filters contacts by name", async () => {
    const user = userEvent.setup()
    render(
      <PersonList
        people={[
          { id: "1", href: "/customers/1", name: "Priya Sharma", detail: "9000000001" },
          { id: "2", href: "/customers/2", name: "Amit Verma", detail: "9000000002" },
        ]}
        loading={false}
        failed={false}
        emptyTitle="None"
        emptyDescription="None yet"
      />
    )
    await user.type(screen.getByRole("textbox", { name: "Search contacts" }), "priya")
    expect(screen.getByText("Priya Sharma")).toBeInTheDocument()
    expect(screen.queryByText("Amit Verma")).not.toBeInTheDocument()
  })

  it("lists only occupied days in the phone agenda", () => {
    render(
      <MonthBoard
        cursor={new Date(2026, 10, 11)}
        onChange={() => {}}
        marks={[{ id: "a", day: "2026-11-11", label: "Broadcast: Launch", href: "/campaigns/a" }]}
        empty="Nothing booked or scheduled this month."
      />
    )
    expect(screen.getAllByRole("link", { name: "Broadcast: Launch" }).length).toBeGreaterThan(0)
    expect(screen.getByRole("button", { name: "Today" })).toBeInTheDocument()
  })
})
