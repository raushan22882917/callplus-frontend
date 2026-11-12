import { apiClient } from "@/lib/api/client"

export type TemplateCategory = "UTILITY" | "MARKETING" | "AUTHENTICATION"
export type TemplateStatus = "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "PAUSED" | "DISABLED" | string

export interface TemplateButton {
  type: "QUICK_REPLY" | "URL" | "PHONE_NUMBER"
  text: string
  url?: string
  phone_number?: string
}

export interface WhatsAppTemplate {
  id: string
  whatsapp_account_id: string | null
  name: string
  language: string
  category: TemplateCategory
  purpose: string
  header_text: string | null
  body: string
  footer_text: string | null
  buttons: TemplateButton[]
  variables: string[]
  examples: Record<string, string>
  status: TemplateStatus
  rejection_reason: string | null
  meta_template_id: string | null
  created_at: string
  updated_at: string
  problems: string[]
  preview: string
}

export interface TemplateInput {
  name?: string
  language: string
  category: TemplateCategory
  purpose: string
  header_text?: string | null
  body: string
  footer_text?: string | null
  buttons: TemplateButton[]
  examples: Record<string, string>
  whatsapp_account_id?: string | null
  submit?: boolean
}

export interface LibraryItem {
  purpose: string
  title: string
  name: string
  category: TemplateCategory
  header_text: string | null
  body: string
  footer_text: string | null
  buttons: TemplateButton[]
}

export interface TemplateLibrary {
  library: LibraryItem[]
  variables: Record<string, { label: string; example: string }>
  purposes: Record<string, string>
}

export const apiTemplateLibrary = async (): Promise<TemplateLibrary> =>
  (await apiClient.get<TemplateLibrary>("/whatsapp-templates/library")).data
export const apiListTemplates = async (sync = false): Promise<WhatsAppTemplate[]> =>
  (await apiClient.get<WhatsAppTemplate[]>("/whatsapp-templates", { params: sync ? { sync: true } : {} })).data
export const apiSyncTemplates = async (): Promise<WhatsAppTemplate[]> =>
  (await apiClient.post<WhatsAppTemplate[]>("/whatsapp-templates/sync")).data
export const apiSaveTemplate = async (data: TemplateInput, id?: string): Promise<WhatsAppTemplate> =>
  id
    ? (await apiClient.put<WhatsAppTemplate>(`/whatsapp-templates/${id}`, data)).data
    : (await apiClient.post<WhatsAppTemplate>("/whatsapp-templates", data)).data
export const apiSubmitTemplate = async (id: string): Promise<WhatsAppTemplate> =>
  (await apiClient.post<WhatsAppTemplate>(`/whatsapp-templates/${id}/submit`)).data
export const apiDeleteTemplate = async (id: string): Promise<void> => {
  await apiClient.delete(`/whatsapp-templates/${id}`)
}
export const apiSendTemplateToThread = async (conversationId: string, templateId: string, values: Record<string, string> = {}) =>
  (await apiClient.post(`/channels/conversations/${conversationId}/template`, { template_id: templateId, values })).data

export const LANGUAGES: { code: string; label: string }[] = [
  { code: "en", label: "English" },
  { code: "en_US", label: "English (US)" },
  { code: "hi", label: "Hindi" },
  { code: "mr", label: "Marathi" },
  { code: "bn", label: "Bengali" },
  { code: "gu", label: "Gujarati" },
  { code: "pa", label: "Punjabi" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "kn", label: "Kannada" },
  { code: "ml", label: "Malayalam" },
]

export const CATEGORY_LABELS: Record<TemplateCategory, { label: string; hint: string }> = {
  UTILITY: { label: "Booking & updates", hint: "Confirmations, reminders, payment links. Cheapest and approved fastest." },
  MARKETING: { label: "Marketing", hint: "Offers, promotions, feedback requests. Customers can opt out." },
  AUTHENTICATION: { label: "Login code", hint: "One-time codes only. Must contain exactly {{code}}." },
}

export const STATUS_STYLES: Record<string, { label: string; className: string; help: string }> = {
  DRAFT: { label: "Draft", className: "bg-stone-100 text-stone-600 ", help: "Not sent to Meta yet." },
  PENDING: { label: "Waiting for Meta", className: "bg-amber-100 text-amber-700 ", help: "Meta usually decides within minutes to a day." },
  APPROVED: { label: "Approved", className: "bg-emerald-100 text-emerald-700 ", help: "Ready to send." },
  REJECTED: { label: "Rejected", className: "bg-rose-100 text-rose-700 ", help: "Edit it and submit again." },
  PAUSED: { label: "Paused by Meta", className: "bg-orange-100 text-orange-700 ", help: "Customers reported it; Meta paused it for a while." },
  DISABLED: { label: "Disabled by Meta", className: "bg-rose-100 text-rose-700 ", help: "Meta switched it off. Create a new one." },
}

/** What the customer reads, with blanks filled from examples. Mirrors the server's render(). */
export function renderTemplate(
  t: Pick<TemplateInput, "header_text" | "body" | "footer_text" | "examples">,
  variables: TemplateLibrary["variables"] | undefined,
  values: Record<string, string> = {}
): string {
  const body = (t.body || "").replace(/\{\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}\}/g, (_, raw: string) => {
    const key = raw.toLowerCase()
    return values[key] || t.examples?.[key] || variables?.[key]?.example || key.replace(/_/g, " ")
  })
  return [t.header_text, body, t.footer_text].filter(Boolean).join("\n")
}

export const blanksIn = (body: string): string[] => {
  const out: string[] = []
  for (const m of body.matchAll(/\{\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}\}/g)) {
    const k = m[1].toLowerCase()
    if (!out.includes(k)) out.push(k)
  }
  return out
}
