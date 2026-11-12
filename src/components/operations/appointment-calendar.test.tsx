import { render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { AppointmentCalendar } from "./appointment-calendar"
import * as ops from "@/lib/api/operations"
import { useAuthStore } from "@/lib/stores/auth-store"

vi.mock("@/lib/api/operations", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/operations")>()),
  apiGetAppointments: vi.fn(),
  apiGetResources: vi.fn(),
  apiGetCalendarCallbacks: vi.fn(),
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>)

describe("AppointmentCalendar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ currentTenant: { id: "t1", name: "Shop", slug: "shop" } } as never)
    vi.mocked(ops.apiGetResources).mockResolvedValue([])
    vi.mocked(ops.apiGetAppointments).mockResolvedValue([])
    vi.mocked(ops.apiGetCalendarCallbacks).mockResolvedValue({ events: [], nearest_at: null })
  })

  it("shows the whole day, from 00:00 to 23:00, so night and early appointments are never hidden", async () => {
    wrap(<AppointmentCalendar canManage />)
    await waitFor(() => expect(screen.getByText("00:00")).toBeInTheDocument())
    for (const h of ["00:00", "03:00", "07:00", "12:00", "20:00", "23:00"]) {
      expect(screen.getByText(h)).toBeInTheDocument()
    }
    expect(screen.getAllByText(/^\d\d:00$/)).toHaveLength(24)
  })

  it("puts a callback request on the day and time the customer asked for", async () => {
    const start = new Date()
    start.setHours(16, 0, 0, 0)
    const end = new Date(start.getTime() + 30 * 60 * 1000)
    vi.mocked(ops.apiGetCalendarCallbacks).mockResolvedValue({
      events: [
        {
          id: "c1",
          kind: "ticket",
          start_at: start.toISOString(),
          end_at: end.toISOString(),
          title: "Asha",
          detail: "Air fitting",
          customer_name: "Asha",
          ticket_id: "tk1",
        },
      ],
      nearest_at: null,
    })
    wrap(<AppointmentCalendar canManage={false} />)
    expect(await screen.findByText("Asha")).toBeInTheDocument()
    expect(screen.getByText("Air fitting")).toBeInTheDocument()
    expect(screen.queryByText(/No appointments/)).not.toBeInTheDocument()
  })

  it("offers the day that has a request when this week is empty", async () => {
    vi.mocked(ops.apiGetCalendarCallbacks).mockResolvedValue({
      events: [],
      nearest_at: "2026-10-20T10:30:00Z",
    })
    wrap(<AppointmentCalendar canManage={false} />)
    expect(await screen.findByRole("button", { name: /Show the request on Oct 20/ })).toBeInTheDocument()
  })
})
