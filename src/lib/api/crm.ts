import { apiClient } from "@/lib/api/client"

export type CrmStage =
  | "new_lead"
  | "contacted"
  | "qualified"
  | "demo"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost"

export const CRM_STAGES: { value: CrmStage; label: string }[] = [
  { value: "new_lead", label: "New Lead" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "demo", label: "Demo" },
  { value: "proposal", label: "Proposal" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
]

export type CrmTaskType = "call" | "whatsapp" | "email" | "todo"
export type CrmTaskStatus = "open" | "done" | "cancelled"

export interface CrmCompany {
  id: string
  name: string
  domain: string | null
  industry: string | null
  phone: string | null
  website: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CrmLead {
  id: string
  name: string
  email: string | null
  phone: string | null
  company_id: string | null
  customer_id: string | null
  owner_user_id: string | null
  source_call_id: string | null
  stage: CrmStage
  stage_changed_at: string
  lost_reason: string | null
  source: string | null
  tags: string[]
  custom_fields: Record<string, unknown>
  value: string
  currency: string
  score: number
  score_breakdown: { rule: string; points: number; detail: string }[]
  scored_at: string | null
  created_at: string
  updated_at: string
}

export interface LeadInput {
  name: string
  email?: string | null
  phone?: string | null
  company_id?: string | null
  customer_id?: string | null
  owner_user_id?: string | null
  stage?: CrmStage
  source?: string | null
  tags?: string[]
  custom_fields?: Record<string, unknown>
  value?: number
  currency?: string
  score?: number | null
}

export interface PipelineStage {
  stage: CrmStage
  count: number
  total_value: string
  leads: CrmLead[]
}

export interface Pipeline {
  stages: PipelineStage[]
  total_leads: number
  total_value: string
}

export interface ImportResult {
  created: number
  skipped: { row: number; reason: string }[]
}

export interface TimelineItem {
  type: "note" | "stage_change" | "task" | "call"
  id: string
  at: string
  title: string
  body: string | null
  data: Record<string, unknown>
}

export interface CrmDeal {
  id: string
  title: string
  lead_id: string | null
  company_id: string | null
  customer_id: string | null
  owner_user_id: string | null
  stage: CrmStage
  value: string
  currency: string
  expected_close_date: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
}

export interface DealInput {
  title: string
  lead_id?: string | null
  company_id?: string | null
  owner_user_id?: string | null
  stage?: CrmStage
  value?: number
  currency?: string
  expected_close_date?: string | null
}

export interface CrmTask {
  id: string
  title: string
  description: string | null
  type: CrmTaskType
  status: CrmTaskStatus
  due_at: string | null
  completed_at: string | null
  assignee_user_id: string | null
  lead_id: string | null
  deal_id: string | null
  customer_id: string | null
  created_by_ai: boolean
  created_at: string
  updated_at: string
}

export interface TaskInput {
  title: string
  description?: string | null
  type?: CrmTaskType
  due_at?: string | null
  assignee_user_id?: string | null
  lead_id?: string | null
  deal_id?: string | null
}

export interface CrmNote {
  id: string
  kind: string
  body: string
  author_user_id: string | null
  lead_id: string | null
  deal_id: string | null
  created_at: string
}

export interface LeadFilters {
  stage?: CrmStage
  source?: string
  tag?: string
  min_score?: number
  q?: string
  limit?: number
  offset?: number
}

function clean<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null)
  ) as Partial<T>
}

// pipeline
export async function apiGetPipeline(q?: string): Promise<Pipeline> {
  return (await apiClient.get<Pipeline>("/crm/pipeline", { params: clean({ q }) })).data
}

// companies
export async function apiGetCompanies(): Promise<CrmCompany[]> {
  return (await apiClient.get<CrmCompany[]>("/crm/companies", { params: { limit: 500 } })).data
}
export async function apiCreateCompany(name: string): Promise<CrmCompany> {
  return (await apiClient.post<CrmCompany>("/crm/companies", { name })).data
}

// leads
export async function apiGetLeads(filters: LeadFilters = {}): Promise<CrmLead[]> {
  return (await apiClient.get<CrmLead[]>("/crm/leads", { params: clean(filters) })).data
}
export async function apiGetLead(id: string): Promise<CrmLead> {
  return (await apiClient.get<CrmLead>(`/crm/leads/${id}`)).data
}
export async function apiCreateLead(data: LeadInput): Promise<CrmLead> {
  return (await apiClient.post<CrmLead>("/crm/leads", data)).data
}
export async function apiUpdateLead(id: string, data: Partial<LeadInput>): Promise<CrmLead> {
  return (await apiClient.patch<CrmLead>(`/crm/leads/${id}`, data)).data
}
export async function apiDeleteLead(id: string): Promise<void> {
  await apiClient.delete(`/crm/leads/${id}`)
}
export async function apiMoveLead(
  id: string,
  stage: CrmStage,
  lost_reason?: string
): Promise<CrmLead> {
  return (await apiClient.post<CrmLead>(`/crm/leads/${id}/move`, { stage, lost_reason })).data
}
export async function apiRescoreLead(id: string): Promise<CrmLead> {
  return (await apiClient.post<CrmLead>(`/crm/leads/${id}/rescore`)).data
}
export async function apiRescoreAllLeads(): Promise<{ rescored: number }> {
  return (await apiClient.post<{ rescored: number }>("/crm/leads/rescore")).data
}
export async function apiGetLeadTimeline(id: string): Promise<TimelineItem[]> {
  return (await apiClient.get<TimelineItem[]>(`/crm/leads/${id}/timeline`)).data
}
export async function apiImportLeads(file: File, source: string): Promise<ImportResult> {
  const form = new FormData()
  form.append("file", file)
  return (
    await apiClient.post<ImportResult>("/crm/leads/import", form, {
      params: clean({ source }),
      headers: { "Content-Type": "multipart/form-data" },
    })
  ).data
}

// deals
export async function apiGetDeals(stage?: CrmStage): Promise<CrmDeal[]> {
  return (await apiClient.get<CrmDeal[]>("/crm/deals", { params: clean({ stage, limit: 500 }) })).data
}
export async function apiCreateDeal(data: DealInput): Promise<CrmDeal> {
  return (await apiClient.post<CrmDeal>("/crm/deals", data)).data
}
export async function apiUpdateDeal(id: string, data: Partial<DealInput>): Promise<CrmDeal> {
  return (await apiClient.patch<CrmDeal>(`/crm/deals/${id}`, data)).data
}
export async function apiDeleteDeal(id: string): Promise<void> {
  await apiClient.delete(`/crm/deals/${id}`)
}

// tasks
export async function apiGetTasks(params: {
  due?: "today" | "overdue"
  status?: CrmTaskStatus
  lead_id?: string
} = {}): Promise<CrmTask[]> {
  return (await apiClient.get<CrmTask[]>("/crm/tasks", { params: clean({ ...params, limit: 500 }) })).data
}
export async function apiCreateTask(data: TaskInput): Promise<CrmTask> {
  return (await apiClient.post<CrmTask>("/crm/tasks", data)).data
}
export async function apiUpdateTask(
  id: string,
  data: Partial<TaskInput> & { status?: CrmTaskStatus }
): Promise<CrmTask> {
  return (await apiClient.patch<CrmTask>(`/crm/tasks/${id}`, data)).data
}
export async function apiDeleteTask(id: string): Promise<void> {
  await apiClient.delete(`/crm/tasks/${id}`)
}

// notes
export async function apiCreateNote(data: { body: string; lead_id?: string; deal_id?: string }): Promise<CrmNote> {
  return (await apiClient.post<CrmNote>("/crm/notes", data)).data
}
export async function apiDeleteNote(id: string): Promise<void> {
  await apiClient.delete(`/crm/notes/${id}`)
}
