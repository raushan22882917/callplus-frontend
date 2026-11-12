import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/privacy"
import type { Breach, Checklist, PrivacyProfile, PrivacyRequest } from "@/lib/api/privacy"
import { renderWithQuery, signIn } from "@/test/utils"
import { toast } from "sonner"
import PublicPrivacyPage from "@/app/privacy/[slug]/page"
import { BreachesPanel } from "./breaches-panel"
import { ChecklistCard } from "./checklist-card"
import { ConsentCard } from "./consent-card"
import { ProfileForm } from "./profile-form"
import { RequestsPanel } from "./requests-panel"

vi.mock("@/lib/api/privacy", async (orig) => ({ ...(await orig<typeof import("@/lib/api/privacy")>()), ...Object.fromEntries(
  ["apiGetPrivacyProfile", "apiUpdatePrivacyProfile", "apiGetPrivacyChecklist", "apiConsentSummary", "apiWithdrawConsent",
   "apiListPrivacyRequests", "apiLogPrivacyRequest", "apiVerifyPrivacyRequest", "apiFulfilPrivacyRequest",
   "apiRejectPrivacyRequest", "apiExportPrivacyRequest", "apiListBreaches", "apiLogBreach", "apiUpdateBreach",
   "apiBreachDraft", "apiPublicNotice", "apiPublicRequest", "apiPublicRequestStatus", "apiPublicWithdraw"].map((n) => [n, vi.fn()]),
) }))
vi.mock("next/navigation", () => ({ useParams: () => ({ slug: "demo-salon" }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }))

const profile: PrivacyProfile = {
  legal_name: "Demo Salon Pvt Ltd", officer_name: null, officer_title: "Grievance Officer", officer_email: null,
  officer_phone: null, address: null, purposes: ["Replying to your enquiry"], retention_summary: "We keep your details only as long as needed.",
  extra_notice: null, notice_version: 3, call_disclosure_enabled: true, call_disclosure_text: "This call is with an AI assistant.",
  request_sla_days: 30, email_marketing_requires_consent: false, notice_lines: ["Demo collects your name.", "By continuing you confirm that you are 18 or older."],
  public_url: "https://app.example.com/privacy/demo-salon",
}

const request = (over: Partial<PrivacyRequest>): PrivacyRequest => ({
  id: "r1", reference: "PR-AAAA1111", kind: "erasure", status: "received", subject_name: "Sam", subject_email: "sam@example.com",
  subject_phone: null, details: null, customer_id: "c1", verified_at: null, due_at: "2026-11-20T00:00:00Z", completed_at: null,
  resolution: null, created_at: "2026-10-20T00:00:00Z", state: "open", ...over,
})

const breach = (over: Partial<Breach>): Breach => ({
  id: "b1", title: "Lost laptop", description: "A laptop with the CRM open was lost.", discovered_at: "2026-10-20T00:00:00Z",
  occurred_at: null, data_categories: [], approx_people: null, likely_impact: null, mitigation: null, status: "open",
  report_due_at: "2026-10-23T00:00:00Z", board_notified_at: null, board_reference: null, principals_notified_at: null,
  principals_notified_how: null, closed_at: null, state: "report_due", ...over,
})

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["settings.manage"])
})

describe("ChecklistCard", () => {
  it("shows what is done and links each open item to where it is fixed", async () => {
    const data: Checklist = { score: 1, total: 2, items: [
      { key: "officer", label: "Grievance officer named", ok: false, hint: "Add a contact", href: "settings/privacy" },
      { key: "retention", label: "Automatic deletion is on", ok: true, hint: "", href: "settings/security" },
    ] }
    vi.mocked(api.apiGetPrivacyChecklist).mockResolvedValue(data)
    renderWithQuery(<ChecklistCard />)
    expect(await screen.findByText(/1 of 2 done/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Add a contact" })).toHaveAttribute("href", "/settings/privacy")
    expect(screen.getByLabelText("Done")).toBeInTheDocument()
    expect(screen.getByLabelText("To do")).toBeInTheDocument()
  })
})

describe("ProfileForm", () => {
  it("loads the notice, shows what visitors see and saves cleaned values", async () => {
    vi.mocked(api.apiGetPrivacyProfile).mockResolvedValue(profile)
    vi.mocked(api.apiUpdatePrivacyProfile).mockImplementation(async (d) => ({ ...profile, ...d, notice_version: 4 }))
    const user = userEvent.setup()
    renderWithQuery(<ProfileForm canEdit />)

    expect(await screen.findByDisplayValue("Demo Salon Pvt Ltd")).toBeInTheDocument()
    expect(screen.getByText(/notice version 3/)).toBeInTheDocument()
    expect(screen.getByText(/18 or older/)).toBeInTheDocument()

    await user.type(screen.getByLabelText("Officer email"), "dpo@demo.com")
    await user.type(screen.getByLabelText("Grievance officer name"), "  Asha Rao ")
    await user.click(screen.getByRole("button", { name: "Save privacy details" }))
    await waitFor(() => expect(api.apiUpdatePrivacyProfile).toHaveBeenCalledTimes(1))
    const sent = vi.mocked(api.apiUpdatePrivacyProfile).mock.calls[0][0]
    expect(sent).toMatchObject({ officer_email: "dpo@demo.com", officer_name: "Asha Rao", address: null, purposes: ["Replying to your enquiry"] })
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Privacy details saved"))
  })

  it("will not save without a reason for collecting data", async () => {
    vi.mocked(api.apiGetPrivacyProfile).mockResolvedValue(profile)
    const user = userEvent.setup()
    renderWithQuery(<ProfileForm canEdit />)
    await user.clear(await screen.findByLabelText(/Why you collect personal data/))
    expect(screen.getByRole("button", { name: "Save privacy details" })).toBeDisabled()
  })

  it("is read-only without edit rights", async () => {
    vi.mocked(api.apiGetPrivacyProfile).mockResolvedValue(profile)
    renderWithQuery(<ProfileForm canEdit={false} />)
    expect(await screen.findByLabelText("Officer email")).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Save privacy details" })).not.toBeInTheDocument()
  })
})

describe("ConsentCard", () => {
  it("shows counts per purpose and records a withdrawal by phone", async () => {
    vi.mocked(api.apiConsentSummary).mockResolvedValue({ enquiry: { granted: 4, withdrawn: 1 }, call_back: { granted: 2, withdrawn: 0 } })
    vi.mocked(api.apiWithdrawConsent).mockResolvedValue({ consents_withdrawn: 2, numbers_blocked: 1 })
    const user = userEvent.setup()
    renderWithQuery(<ConsentCard canEdit />)
    expect(await screen.findByText("4 active, 1 withdrawn")).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Record a withdrawal/), "+91 98765 43210")
    await user.click(screen.getByRole("button", { name: "Withdraw consent" }))
    await waitFor(() => expect(api.apiWithdrawConsent).toHaveBeenCalledWith({ phone: "+91 98765 43210" }))
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    expect(vi.mocked(toast.success).mock.calls[0][0]).toContain("will not be called again")
  })

  it("sends an email as an email", async () => {
    vi.mocked(api.apiConsentSummary).mockResolvedValue({})
    vi.mocked(api.apiWithdrawConsent).mockResolvedValue({ consents_withdrawn: 0, numbers_blocked: 0 })
    const user = userEvent.setup()
    renderWithQuery(<ConsentCard canEdit />)
    expect(await screen.findByText("No consents recorded yet.")).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Record a withdrawal/), "a@b.co")
    await user.click(screen.getByRole("button", { name: "Withdraw consent" }))
    await waitFor(() => expect(api.apiWithdrawConsent).toHaveBeenCalledWith({ email: "a@b.co" }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("No active consent was found for that contact"))
  })
})

describe("RequestsPanel", () => {
  it("makes the officer confirm identity before anything else, then asks twice before deleting", async () => {
    vi.mocked(api.apiListPrivacyRequests).mockResolvedValue([request({})])
    vi.mocked(api.apiVerifyPrivacyRequest).mockResolvedValue(request({ verified_at: "2026-10-20T01:00:00Z", status: "in_progress" }))
    vi.mocked(api.apiFulfilPrivacyRequest).mockResolvedValue(request({ status: "completed", state: "done", resolution: "Personal data erased." }))
    const user = userEvent.setup()
    renderWithQuery(<RequestsPanel />)

    expect(await screen.findByText("PR-AAAA1111")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Delete their data/ })).not.toBeInTheDocument()
    expect(screen.getByText(/found in your customers/)).toBeInTheDocument()

    // the list refetches after verifying; show the verified row
    vi.mocked(api.apiListPrivacyRequests).mockResolvedValue([request({ verified_at: "2026-10-20T01:00:00Z", status: "in_progress" })])
    await user.click(screen.getByRole("button", { name: "I have confirmed their identity" }))
    await waitFor(() => expect(api.apiVerifyPrivacyRequest).toHaveBeenCalledWith("r1"))

    const del = await screen.findByRole("button", { name: "Delete their data" })
    await user.click(del)
    expect(api.apiFulfilPrivacyRequest).not.toHaveBeenCalled() // first click only asks
    await user.click(screen.getByRole("button", { name: "Yes, delete permanently" }))
    await waitFor(() => expect(api.apiFulfilPrivacyRequest).toHaveBeenCalledWith("r1", undefined))
  })

  it("needs a note to close a correction, and flags overdue ones", async () => {
    vi.mocked(api.apiListPrivacyRequests).mockResolvedValue([
      request({ id: "r2", kind: "correction", state: "overdue", verified_at: "2026-10-20T01:00:00Z" }),
    ])
    vi.mocked(api.apiFulfilPrivacyRequest).mockResolvedValue(request({ id: "r2", state: "done", status: "completed" }))
    const user = userEvent.setup()
    renderWithQuery(<RequestsPanel />)
    expect(await screen.findByText("Overdue")).toBeInTheDocument()
    const done = screen.getByRole("button", { name: "Mark as done" })
    expect(done).toBeDisabled()
    await user.type(screen.getByLabelText(/Note for the person/), "Fixed the spelling")
    await user.click(done)
    await waitFor(() => expect(api.apiFulfilPrivacyRequest).toHaveBeenCalledWith("r2", "Fixed the spelling"))
  })

  it("rejects with the note as the reason", async () => {
    vi.mocked(api.apiListPrivacyRequests).mockResolvedValue([request({ kind: "grievance", verified_at: "2026-10-20T01:00:00Z" })])
    vi.mocked(api.apiRejectPrivacyRequest).mockResolvedValue(request({ status: "rejected", state: "done" }))
    const user = userEvent.setup()
    renderWithQuery(<RequestsPanel />)
    const reject = await screen.findByRole("button", { name: /Reject with the note/ })
    expect(reject).toBeDisabled()
    await user.type(screen.getByLabelText(/Note for the person/), "Not about us")
    await user.click(reject)
    await waitFor(() => expect(api.apiRejectPrivacyRequest).toHaveBeenCalledWith("r1", "Not about us"))
  })

  it("logs a request that arrived by phone", async () => {
    vi.mocked(api.apiListPrivacyRequests).mockResolvedValue([])
    vi.mocked(api.apiLogPrivacyRequest).mockResolvedValue(request({}))
    const user = userEvent.setup()
    renderWithQuery(<RequestsPanel />)
    await user.type(await screen.findByLabelText("Their name"), "Ria")
    await user.type(screen.getByLabelText("Phone or email"), "ria@example.com")
    await user.selectOptions(screen.getByLabelText("What they ask for"), "erasure")
    await user.click(screen.getByRole("button", { name: "Log request" }))
    await waitFor(() => expect(api.apiLogPrivacyRequest).toHaveBeenCalledWith({ kind: "erasure", name: "Ria", email: "ria@example.com", details: undefined }))
  })
})

describe("BreachesPanel", () => {
  it("shows the deadline and logs, drafts and reports an incident", async () => {
    vi.mocked(api.apiListBreaches).mockResolvedValue([breach({})])
    vi.mocked(api.apiBreachDraft).mockResolvedValue({ to_people: "Subject: A security incident", to_board: { likely_impact: null } })
    vi.mocked(api.apiUpdateBreach).mockResolvedValue(breach({ state: "reported" }))
    const user = userEvent.setup()
    renderWithQuery(<BreachesPanel />)

    expect(await screen.findByText("Report due")).toBeInTheDocument()
    expect(screen.getByText(/Detailed report to the Data Protection Board due by/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Draft the notices" }))
    expect(await screen.findByText(/Subject: A security incident/)).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Board acknowledgement number/), "DPB-7")
    await user.click(screen.getByRole("button", { name: "I have reported it to the Board" }))
    await waitFor(() => expect(api.apiUpdateBreach).toHaveBeenCalledWith("b1", { board_notified: true, board_reference: "DPB-7" }))
  })

  it("needs a title and a real description before logging", async () => {
    vi.mocked(api.apiListBreaches).mockResolvedValue([])
    vi.mocked(api.apiLogBreach).mockResolvedValue(breach({}))
    const user = userEvent.setup()
    renderWithQuery(<BreachesPanel />)
    const submit = await screen.findByRole("button", { name: "Log incident" })
    expect(submit).toBeDisabled()
    await user.type(screen.getByLabelText(/What happened, in a few words/), "Wrong email")
    await user.type(screen.getByLabelText(/Describe it/), "Export sent to wrong person")
    await user.type(screen.getByLabelText(/Kinds of data/), "names, phone numbers,")
    await user.type(screen.getByLabelText(/Roughly how many people/), "40")
    await user.click(submit)
    await waitFor(() => expect(api.apiLogBreach).toHaveBeenCalledTimes(1))
    expect(vi.mocked(api.apiLogBreach).mock.calls[0][0]).toMatchObject({
      title: "Wrong email", data_categories: ["names", "phone numbers"], approx_people: 40,
    })
  })
})

describe("public privacy page", () => {
  const notice = {
    business: "Demo Salon", version: 2, lines: ["Demo collects your name.", "By continuing you confirm that you are 18 or older."],
    purposes: ["Replying"], retention: "x", officer: { name: "Asha Rao", title: "Grievance Officer", email: "dpo@demo.com", phone: null },
    address: "1 MG Road", sla_days: 30,
  }
  const open = () => renderWithQuery(<PublicPrivacyPage />)

  it("shows the notice, rights and who to contact without signing in", async () => {
    vi.mocked(api.apiPublicNotice).mockResolvedValue(notice)
    open()
    expect(await screen.findByText(/Privacy notice: Demo Salon/)).toBeInTheDocument()
    expect(screen.getByText(/18 or older/)).toBeInTheDocument()
    expect(screen.getByText(/Asha Rao · dpo@demo.com/)).toBeInTheDocument()
    expect(api.apiPublicNotice).toHaveBeenCalledWith("demo-salon")
  })

  it("says so plainly when there is no notice at that address", async () => {
    vi.mocked(api.apiPublicNotice).mockRejectedValue(new Error("404"))
    open()
    expect(await screen.findByText(/could not find a privacy notice/)).toBeInTheDocument()
  })

  it("sends a request and hands back a reference", async () => {
    vi.mocked(api.apiPublicNotice).mockResolvedValue(notice)
    vi.mocked(api.apiPublicRequest).mockResolvedValue({ reference: "PR-1A2B3C4D", due_at: "2026-11-20T00:00:00Z" })
    const user = userEvent.setup()
    open()
    await user.type(await screen.findByLabelText("Your name"), "Sam")
    await user.type(screen.getByLabelText(/Phone number or email we hold/), "sam@example.com")
    await user.selectOptions(screen.getByLabelText("What would you like us to do?"), "erasure")
    await user.click(screen.getByRole("button", { name: "Send request" }))
    expect(await screen.findByText("PR-1A2B3C4D")).toBeInTheDocument()
    expect(api.apiPublicRequest).toHaveBeenCalledWith("demo-salon", { kind: "erasure", name: "Sam", email: "sam@example.com", details: undefined, website: "" })
  })

  it("withdraws consent and checks a request's progress", async () => {
    vi.mocked(api.apiPublicNotice).mockResolvedValue(notice)
    vi.mocked(api.apiPublicWithdraw).mockResolvedValue({ ok: true })
    vi.mocked(api.apiPublicRequestStatus).mockResolvedValue({ reference: "PR-1", kind: "erasure", status: "completed", due_at: "2026-11-20T00:00:00Z", completed_at: "2026-10-25T00:00:00Z", resolution: "Personal data erased." })
    const user = userEvent.setup()
    open()
    await user.type(await screen.findByLabelText("Phone number or email you gave us"), "+919699234605")
    await user.click(screen.getByRole("button", { name: "Withdraw my consent now" }))
    expect(await screen.findByText(/will not call this number/)).toBeInTheDocument()
    expect(api.apiPublicWithdraw).toHaveBeenCalledWith("demo-salon", { phone: "+919699234605" })

    await user.type(screen.getByLabelText("Reference"), "PR-1")
    await user.type(screen.getByLabelText("Phone or email you used"), "+919699234605")
    await user.click(screen.getByRole("button", { name: "Check progress" }))
    expect(await screen.findByText(/Personal data erased\./)).toBeInTheDocument()
  })
})
