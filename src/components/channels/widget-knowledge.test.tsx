import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/channels"
import * as guardrails from "@/lib/api/guardrails"
import * as knowledge from "@/lib/api/knowledge"
import { useAuthStore } from "@/lib/stores/auth-store"
import { renderWithQuery, signIn } from "@/test/utils"
import {
  DEFAULT_DESIGN,
  DEFAULT_FALLBACK,
  designFromConfig,
  designToConfig,
  knowledgeErrors,
  parseQuickReplies,
  type WidgetDesign,
} from "./widget-design"
import { KnowledgeSections } from "./widget-knowledge"

vi.mock("@/lib/api/channels")
vi.mock("@/lib/api/knowledge", () => ({
  apiListKnowledgeDocuments: vi.fn().mockResolvedValue([]),
  apiListKnowledgeSources: vi.fn().mockResolvedValue([]),
  apiCreateKnowledgeDocument: vi.fn(),
  apiUploadKnowledgeDocument: vi.fn(),
  apiDeleteKnowledgeDocument: vi.fn(),
  apiCreateKnowledgeSource: vi.fn(),
  apiDeleteKnowledgeSource: vi.fn(),
  apiResyncKnowledgeSource: vi.fn(),
  apiUpdateKnowledgeSource: vi.fn(),
  apiSearchKnowledge: vi.fn().mockResolvedValue([]),
  apiReindexKnowledge: vi.fn(),
  KNOWLEDGE_FILE_TYPES: ".txt,.md,.pdf",
  KNOWLEDGE_MAX_BYTES: 10_000_000,
}))
vi.mock("@/lib/api/guardrails", () => ({
  apiGetKnowledgeControls: vi.fn().mockResolvedValue([]),
  apiSetKnowledgeControl: vi.fn().mockResolvedValue({}),
}))
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }))

function Harness({ initial = DEFAULT_DESIGN, canManage = true, onChange }: { initial?: WidgetDesign; canManage?: boolean; onChange?: (d: WidgetDesign) => void }) {
  const [design, setDesign] = useState(initial)
  const set = <K extends keyof WidgetDesign>(key: K, value: WidgetDesign[K]) =>
    setDesign((d) => {
      const next = { ...d, [key]: value }
      onChange?.(next)
      return next
    })
  return <KnowledgeSections design={design} set={set} canManage={canManage} />
}

describe("design settings", () => {
  it("uses the knowledge base unless it was switched off", () => {
    expect(designFromConfig({}).use_knowledge).toBe(true)
    expect(designFromConfig({ use_knowledge: false }).use_knowledge).toBe(false)
    expect(designFromConfig({ kb_only: true, fallback_message: "Ask us", quick_replies: ["A", "B"] })).toMatchObject({
      kb_only: true,
      fallback_message: "Ask us",
      quick_replies: "A\nB",
    })
  })

  it("saves exactly what was chosen, including switching the knowledge base off", () => {
    const off = designToConfig({ ...DEFAULT_DESIGN, use_knowledge: false, kb_only: true })
    expect(off.use_knowledge).toBe(false)
    expect(off.kb_only).toBe(false) // "only from the knowledge base" can't apply without it
    const on = designToConfig({ ...DEFAULT_DESIGN, kb_only: true, fallback_message: "  Call us  ", quick_replies: " Hours \n\nhours\nPrice " })
    expect(on).toMatchObject({ use_knowledge: true, kb_only: true, fallback_message: "Call us", quick_replies: ["Hours", "Price"] })
  })

  it("cleans suggested questions: trims, drops blanks and repeats, keeps the order", () => {
    expect(parseQuickReplies("  One \n\nTWO\none\n  ")).toEqual(["One", "TWO"])
    expect(parseQuickReplies("")).toEqual([])
  })

  it("never saves more than four suggestions", () => {
    expect(designToConfig({ ...DEFAULT_DESIGN, quick_replies: "1\n2\n3\n4\n5" }).quick_replies).toEqual(["1", "2", "3", "4"])
  })

  it("flags too many or too long suggestions and an over-long fallback", () => {
    expect(knowledgeErrors({ ...DEFAULT_DESIGN, quick_replies: "1\n2\n3\n4\n5" }).quick_replies).toMatch(/at most 4/)
    expect(knowledgeErrors({ ...DEFAULT_DESIGN, quick_replies: "x".repeat(61) }).quick_replies).toMatch(/under 60/)
    expect(knowledgeErrors({ ...DEFAULT_DESIGN, fallback_message: "x".repeat(301) }).fallback).toMatch(/under 300/)
    expect(knowledgeErrors({ ...DEFAULT_DESIGN, quick_replies: "a\nb", fallback_message: "ok" })).toEqual({ quick_replies: null, fallback: null })
  })
})

const doc = {
  id: "d1",
  title: "Opening hours",
  source: "text" as const,
  chunk_count: 3,
  status: "ready",
  error: null,
  url: null,
  source_id: null,
  created_at: "2026-01-01T00:00:00Z",
}

describe("KnowledgeSections", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(knowledge.apiListKnowledgeDocuments).mockResolvedValue([])
    vi.mocked(knowledge.apiListKnowledgeSources).mockResolvedValue([])
    vi.mocked(guardrails.apiGetKnowledgeControls).mockResolvedValue([])
    useAuthStore.setState({ currentUser: null, currentTenant: null, permissionCodes: [], isAuthenticated: false })
  })

  it("starts on, with the strict mode and fallback hidden until they matter", async () => {
    const user = userEvent.setup()
    renderWithQuery(<Harness />)
    expect(screen.getByRole("switch", { name: "Answer from my knowledge base" })).toBeChecked()
    expect(screen.getByRole("switch", { name: "Only answer from the knowledge base" })).not.toBeChecked()
    expect(screen.queryByLabelText("Fallback message")).not.toBeInTheDocument()

    await user.click(screen.getByRole("switch", { name: "Only answer from the knowledge base" }))
    expect(screen.getByLabelText("Fallback message")).toHaveAttribute("placeholder", DEFAULT_FALLBACK)
  })

  it("hides everything that depends on the knowledge base when it is switched off", async () => {
    const user = userEvent.setup()
    renderWithQuery(<Harness initial={{ ...DEFAULT_DESIGN, kb_only: true }} />)
    await user.click(screen.getByRole("switch", { name: "Answer from my knowledge base" }))
    expect(screen.queryByRole("switch", { name: "Only answer from the knowledge base" })).not.toBeInTheDocument()
    expect(screen.queryByLabelText("Question to try")).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Suggestions, one per line/)).toBeInTheDocument() // suggestions don't need it
  })

  it("links to where documents are managed", () => {
    renderWithQuery(<Harness />)
    expect(screen.getByRole("link", { name: /Guardrails/ })).toHaveAttribute("href", "/guardrails")
  })

  it("shows what the chat would find for a question", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiCheckWebChatKnowledge).mockResolvedValue({
      documents: 6,
      matches: [
        { title: "Opening hours", excerpt: "We are open 10 am to 8 pm, every day.", score: 0.9 },
        { title: "Holidays", excerpt: "Closed on Diwali.", score: 0.2 },
      ],
    })
    renderWithQuery(<Harness />)
    await user.type(screen.getByLabelText("Question to try"), "When are you open?")
    await user.click(screen.getByRole("button", { name: "Check" }))
    await waitFor(() => expect(api.apiCheckWebChatKnowledge).toHaveBeenCalledWith("When are you open?"))
    expect(await screen.findByText("Opening hours")).toBeInTheDocument()
    expect(screen.getAllByText("Best match")).toHaveLength(1) // only the top result is flagged
    expect(screen.getByText("Holidays")).toBeInTheDocument()
    expect(screen.queryByText(/% match/)).not.toBeInTheDocument() // the search rank is not a percentage
    expect(screen.getByText(/open 10 am to 8 pm/)).toBeInTheDocument()
    expect(screen.getByText("6 documents in your knowledge base.")).toBeInTheDocument()
  })

  it("says what visitors would be told when nothing matches in strict mode", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiCheckWebChatKnowledge).mockResolvedValue({ documents: 3, matches: [] })
    renderWithQuery(<Harness initial={{ ...DEFAULT_DESIGN, kb_only: true, fallback_message: "Please call us on 1800." }} />)
    await user.type(screen.getByLabelText("Question to try"), "Do you sell cars?")
    await user.click(screen.getByRole("button", { name: "Check" }))
    expect(await screen.findByText(/Nothing in your documents matches/)).toHaveTextContent("Please call us on 1800.")
  })

  it("explains an empty match when strict mode is off, and an empty knowledge base", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiCheckWebChatKnowledge).mockResolvedValueOnce({ documents: 3, matches: [] })
    const { unmount } = renderWithQuery(<Harness />)
    await user.type(screen.getByLabelText("Question to try"), "Anything")
    await user.click(screen.getByRole("button", { name: "Check" }))
    expect(await screen.findByText(/add a document that covers this/)).toBeInTheDocument()
    unmount()

    vi.mocked(api.apiCheckWebChatKnowledge).mockResolvedValueOnce({ documents: 0, matches: [] })
    renderWithQuery(<Harness />)
    await user.type(screen.getByLabelText("Question to try"), "Anything")
    await user.click(screen.getByRole("button", { name: "Check" }))
    expect(await screen.findByText(/no documents yet/)).toBeInTheDocument()
  })

  it("reports a failed check and won't check an empty question", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiCheckWebChatKnowledge).mockRejectedValue(new Error("boom"))
    renderWithQuery(<Harness />)
    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled()
    await user.type(screen.getByLabelText("Question to try"), "Hello")
    await user.click(screen.getByRole("button", { name: "Check" }))
    expect(await screen.findByRole("alert")).toHaveTextContent(/boom|Couldn't check/)
  })

  it("previews suggestions and flags a fifth one", async () => {
    const user = userEvent.setup()
    renderWithQuery(<Harness />)
    const box = screen.getByLabelText(/Suggestions, one per line/)
    await user.type(box, "Hours{enter}Price")
    expect(screen.getByLabelText("Suggestion preview")).toHaveTextContent("HoursPrice")
    expect(screen.getByText("2/4 used.")).toBeInTheDocument()
    await user.type(box, "{enter}A{enter}B{enter}C")
    expect(screen.getByRole("alert")).toHaveTextContent("at most 4")
    expect(screen.queryByLabelText("Suggestion preview")).not.toBeInTheDocument()
  })

  it("is read-only without permission", () => {
    renderWithQuery(<Harness canManage={false} />)
    expect(screen.getByRole("switch", { name: "Answer from my knowledge base" })).toBeDisabled()
    expect(screen.getByLabelText(/Suggestions, one per line/)).toBeDisabled()
  })

  it("passes every change up so it can be saved", async () => {
    const user = userEvent.setup()
    const seen: WidgetDesign[] = []
    renderWithQuery(<Harness onChange={(d) => seen.push(d)} />)
    await user.click(screen.getByRole("switch", { name: "Only answer from the knowledge base" }))
    expect(seen.at(-1)?.kb_only).toBe(true)
    render(<span />)
  })

  it("shows documents you already have, with how many passages each was split into", async () => {
    vi.mocked(knowledge.apiListKnowledgeDocuments).mockResolvedValue([doc])
    renderWithQuery(<Harness />)
    expect(await screen.findByText("Opening hours")).toBeInTheDocument()
    expect(screen.getByText(/Pasted text · 3 passages/)).toBeInTheDocument()
    expect(screen.getByText(/1 document · 3 passages · 1 used by the chat/)).toBeInTheDocument()
    expect(screen.getByRole("switch", { name: "Use Opening hours in the chat" })).toBeChecked()
  })

  it("keeps an existing document for phone agents only when the chat should not use it", async () => {
    const user = userEvent.setup()
    signIn()
    vi.mocked(knowledge.apiListKnowledgeDocuments).mockResolvedValue([doc])
    renderWithQuery(<Harness />)
    await user.click(await screen.findByRole("switch", { name: "Use Opening hours in the chat" }))
    expect(guardrails.apiSetKnowledgeControl).toHaveBeenCalledWith("d1", { enabled: true, visibility: "internal" })
  })

  it("saves pasted text and the server splits it into passages", async () => {
    const user = userEvent.setup()
    signIn()
    vi.mocked(knowledge.apiCreateKnowledgeDocument).mockResolvedValue({ ...doc, title: "Prices", chunk_count: 2 })
    renderWithQuery(<Harness />)
    await screen.findByRole("tab", { name: "Paste text" })
    await user.type(screen.getByLabelText("Title"), "Prices")
    await user.type(screen.getByLabelText("Text"), "A haircut is 400 rupees.")
    await user.click(screen.getByRole("button", { name: "Save and split into passages" }))
    await waitFor(() => expect(knowledge.apiCreateKnowledgeDocument).toHaveBeenCalledWith("Prices", "A haircut is 400 rupees."))
  })

  it("uploads a file for the same splitting", async () => {
    const user = userEvent.setup()
    signIn()
    vi.mocked(knowledge.apiUploadKnowledgeDocument).mockResolvedValue({ ...doc, source: "upload", title: "hours.txt", chunk_count: 1 })
    renderWithQuery(<Harness />)
    await user.click(await screen.findByRole("tab", { name: "Upload a file" }))
    const file = new File(["Open 10 to 8"], "hours.txt", { type: "text/plain" })
    await user.upload(screen.getByLabelText("File"), file)
    await user.click(screen.getByRole("button", { name: "Upload and split into passages" }))
    await waitFor(() => expect(knowledge.apiUploadKnowledgeDocument).toHaveBeenCalledWith(file, undefined))
  })

  it("starts reading a website into the same library", async () => {
    const user = userEvent.setup()
    signIn()
    vi.mocked(knowledge.apiCreateKnowledgeSource).mockResolvedValue({
      id: "s1",
      kind: "website",
      url: "https://salon.example",
      status: "queued",
      page_limit: 50,
      pages_found: 0,
      pages_done: 0,
      error: null,
      resync_weekly: true,
      last_synced_at: null,
      created_at: "2026-01-01T00:00:00Z",
    })
    renderWithQuery(<Harness />)
    await user.click(await screen.findByRole("tab", { name: "Read a website" }))
    await user.type(screen.getByLabelText("Website address"), "https://salon.example")
    await user.click(screen.getByRole("button", { name: "Read this website" }))
    await waitFor(() => expect(knowledge.apiCreateKnowledgeSource).toHaveBeenCalledWith("https://salon.example", 50))
  })

  it("does not offer adding documents without permission to manage agents", async () => {
    renderWithQuery(<Harness />)
    expect(await screen.findByText(/Adding or removing them needs permission/)).toBeInTheDocument()
    expect(screen.queryByRole("tab", { name: "Paste text" })).not.toBeInTheDocument()
  })
})
