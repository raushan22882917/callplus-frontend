import { apiClient } from "@/lib/api/client"

export type GuardrailKind =
  | "never_reveal"
  | "never_invent_price"
  | "no_refund_without_auth"
  | "restricted_topic"
  | "escalate_keyword"
  | "escalate_on_anger"
  | "escalate_low_confidence"
  | "custom_instruction"
  | "max_discount_percent"
  | "working_hours"

export interface GuardrailRule {
  id: string
  ai_agent_id: string | null
  kind: GuardrailKind
  text: string | null
  params: Record<string, unknown>
  enabled: boolean
  priority: number
  created_at: string
  updated_at: string
}

export interface GuardrailRuleInput {
  kind: GuardrailKind
  ai_agent_id: string | null
  text: string | null
  params: Record<string, unknown>
  enabled: boolean
  priority: number
}

export interface GuardrailTemplate {
  key: string
  title: string
  description: string
  kind: GuardrailKind
  text: string | null
  params: Record<string, unknown>
  priority: number
}

export interface GuardrailEvent {
  id: string
  call_id: string | null
  conversation_id: string | null
  rule_id: string | null
  rule_kind: string
  action: string
  excerpt: string
  created_at: string
}

export interface KnowledgeControl {
  document_id: string
  title: string
  chunk_count: number
  enabled: boolean
  visibility: "customer" | "internal"
  updated_at: string
}

export interface AgentOption {
  id: string
  name: string
}

export const KIND_META: Record<GuardrailKind, { label: string; help: string }> = {
  never_reveal: { label: "Never reveal", help: "Topics or facts the agent must never disclose. Add keywords to also block them in replies." },
  never_invent_price: { label: "Never invent prices", help: "Replies quoting a price not found in the knowledge base or tools are replaced." },
  no_refund_without_auth: { label: "No refund without approval", help: "Refund promises are blocked and the call is handed to a human." },
  restricted_topic: { label: "Restricted topic", help: "Keywords the agent must not discuss; replies touching them are replaced." },
  escalate_keyword: { label: "Escalate on keyword", help: "Hand over to a human when the caller says one of these words." },
  escalate_on_anger: { label: "Escalate when angry", help: "Detects anger in English, Hindi, Hinglish and other Indian languages." },
  escalate_low_confidence: { label: "Escalate when unsure", help: "Hands over when the agent says it does not know." },
  custom_instruction: { label: "Custom instruction", help: "Free-form instruction added to the agent's prompt." },
  max_discount_percent: { label: "Maximum discount", help: "Replies offering a larger discount are replaced." },
  working_hours: { label: "Working hours", help: "Cancels live handovers outside these hours." },
}

export const KINDS = Object.keys(KIND_META) as GuardrailKind[]

export async function apiGetGuardrailRules(): Promise<GuardrailRule[]> {
  return (await apiClient.get<GuardrailRule[]>("/guardrails/rules")).data
}
export async function apiCreateGuardrailRule(data: GuardrailRuleInput): Promise<GuardrailRule> {
  return (await apiClient.post<GuardrailRule>("/guardrails/rules", data)).data
}
export async function apiUpdateGuardrailRule(id: string, data: Partial<GuardrailRuleInput>): Promise<GuardrailRule> {
  return (await apiClient.patch<GuardrailRule>(`/guardrails/rules/${id}`, data)).data
}
export async function apiDeleteGuardrailRule(id: string): Promise<void> {
  await apiClient.delete(`/guardrails/rules/${id}`)
}
export async function apiGetGuardrailTemplates(): Promise<GuardrailTemplate[]> {
  return (await apiClient.get<GuardrailTemplate[]>("/guardrails/defaults")).data
}
export async function apiGetGuardrailEvents(ruleKind?: string): Promise<GuardrailEvent[]> {
  return (await apiClient.get<GuardrailEvent[]>("/guardrails/events", { params: { limit: 100, rule_kind: ruleKind || undefined } })).data
}
export async function apiGetKnowledgeControls(): Promise<KnowledgeControl[]> {
  return (await apiClient.get<KnowledgeControl[]>("/guardrails/knowledge")).data
}
export async function apiSetKnowledgeControl(
  docId: string,
  data: { enabled: boolean; visibility: "customer" | "internal" }
): Promise<KnowledgeControl> {
  return (await apiClient.put<KnowledgeControl>(`/guardrails/knowledge/${docId}`, data)).data
}
export async function apiGetGuardrailAgents(): Promise<AgentOption[]> {
  return (await apiClient.get<AgentOption[]>("/ai-agents")).data
}
