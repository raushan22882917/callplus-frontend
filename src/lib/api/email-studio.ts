import { apiClient } from "@/lib/api/client"
import type { Customer } from "@/lib/types/api"

export interface EmailCampaignStat {
  id: string
  name: string
  status: string
  scheduled_at: string | null
  created_at: string
  sent: number
  failed: number
  pending: number
  opened: number
  clicked: number
}

export interface EmailOverview {
  campaigns_by_status: Record<string, number>
  contacts_by_status: Record<string, number>
  customers_with_email: number
  customers_total: number
  opens: number
  clicks: number
  delivered_basis: number
  daily_sends: { day: string; count: number }[]
  campaigns: EmailCampaignStat[]
}

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  body: string
}

export async function apiGetEmailOverview(): Promise<EmailOverview> {
  return (await apiClient.get<EmailOverview>("/email/overview")).data
}

export async function apiListEmailTemplates(): Promise<EmailTemplate[]> {
  return (await apiClient.get<EmailTemplate[]>("/email-templates")).data
}

export async function apiCreateEmailTemplate(data: { name: string; subject: string; body: string }): Promise<EmailTemplate> {
  return (await apiClient.post<EmailTemplate>("/email-templates", data)).data
}

export async function apiUpdateEmailTemplate(id: string, data: { name: string; subject: string; body: string }): Promise<EmailTemplate> {
  return (await apiClient.put<EmailTemplate>(`/email-templates/${id}`, data)).data
}

export async function apiDeleteEmailTemplate(id: string): Promise<void> {
  await apiClient.delete(`/email-templates/${id}`)
}

export async function apiGetEmailContacts(): Promise<Customer[]> {
  return (await apiClient.get<Customer[]>("/customers", { params: { has_email: true, limit: 200 } })).data
}

// ---- AI help: when to send, will it land, better subject lines, how it did ----------------------

export interface SendSlot {
  at: string
  local: string
  score: number
  reason: string
  source: "learned" | "mixed" | "default"
}

export interface SendTimes {
  timezone: string
  slots: SendSlot[]
  /** 7 weekdays (Monday first) by 24 hours of engagement. */
  heatmap: number[][]
  events: number
  learned: number
}

export interface CheckIssue {
  level: "bad" | "warn" | "tip"
  field: "subject" | "body"
  text: string
}

export interface EmailCheck {
  score: number
  label: "good" | "fair" | "risky"
  issues: CheckIssue[]
  stats: { subject_length: number; words: number; links: number }
}

export interface SubjectVariant {
  subject: string
  angle: string
  score: number
  label: "good" | "fair" | "risky"
}

export interface LinkRow {
  url: string
  clicks: number
  people: number
}

export interface CampaignReport {
  id: string
  name: string
  status: string
  sent: number
  failed: number
  pending: number
  opened: number
  clicked: number
  open_rate: number
  click_rate: number
  links: LinkRow[]
  note: string
}

export interface Autopilot {
  enabled: boolean
  goal: string
  mode: "review" | "send"
  /** 0 is Monday. */
  day: number
  last_week: string | null
  last_campaign_id: string | null
  last_run_note: string | null
  ready: string | null
}

export interface AutopilotRun {
  status: "drafted" | "scheduled" | "skipped"
  reason: string | null
  campaign_id: string | null
  score: number | null
}

export async function apiGetSendTimes(): Promise<SendTimes> {
  return (await apiClient.get<SendTimes>("/email/ai/send-times")).data
}

export async function apiCheckEmail(data: { subject: string; body: string }): Promise<EmailCheck> {
  return (await apiClient.post<EmailCheck>("/email/ai/check", data)).data
}

export async function apiSuggestSubjects(data: { subject: string; body: string }): Promise<SubjectVariant[]> {
  return (await apiClient.post<{ variants: SubjectVariant[] }>("/email/ai/subjects", data)).data.variants
}

export async function apiGetCampaignReport(id: string): Promise<CampaignReport> {
  return (await apiClient.get<CampaignReport>(`/email/campaigns/${id}/report`)).data
}

export async function apiAutoSchedule(id: string, data: { at?: string; launch?: boolean }): Promise<{ scheduled_at: string; local: string; status: string; reason: string }> {
  return (await apiClient.post(`/campaigns/${id}/auto-schedule`, data)).data
}

export async function apiGetAutopilot(): Promise<Autopilot> {
  return (await apiClient.get<Autopilot>("/email/autopilot")).data
}

export async function apiSaveAutopilot(data: { enabled: boolean; goal: string; mode: "review" | "send"; day: number }): Promise<Autopilot> {
  return (await apiClient.put<Autopilot>("/email/autopilot", data)).data
}

export async function apiRunAutopilot(): Promise<AutopilotRun> {
  return (await apiClient.post<AutopilotRun>("/email/autopilot/run")).data
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const

/** "2026-11-12T09:30:00+00:00" to the value a datetime-local input wants, in the browser's own time zone. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function percent(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((100 * part) / whole)}%` : "–"
}
