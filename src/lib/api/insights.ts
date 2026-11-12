import { apiClient } from "@/lib/api/client"

export interface QAProblem {
  code: string
  severity: "critical" | "major" | "minor" | string
  message: string
  evidence: string | null
  source: "rule" | "llm" | string
}

export interface QAScore {
  id: string
  call_id: string
  scorecard_id: string | null
  compliance: number | null
  communication: number | null
  resolution: number | null
  sales: number | null
  overall: number
  problems: QAProblem[]
  summary: string | null
  llm_used: boolean
  scored_at: string
}

export interface QAScoreListItem extends QAScore {
  call_created_at: string
  direction: string
  customer_name: string | null
  agent_name: string | null
  duration_seconds: number | null
}

export interface QASummary {
  scored_calls: number
  avg_overall: number | null
  avg_compliance: number | null
  avg_communication: number | null
  avg_resolution: number | null
  avg_sales: number | null
  calls_with_critical_problems: number
}

export interface Scorecard {
  id: string
  name: string
  description: string | null
  is_default: boolean
  greeting_phrases: string[]
  introduction_required: boolean
  script_phrases: string[]
  forbidden_claims: string[]
  closing_phrases: string[]
  max_silence_seconds: number
}
export type ScorecardInput = Omit<Scorecard, "id">

export interface KnowledgeHit {
  document_id: string
  title: string
  content: string
  score: number
}
export interface CopilotTurn {
  speaker: "agent" | "caller"
  text: string
}
export interface CopilotSuggestion {
  suggested_reply: string
  intent: string | null
  next_action: string | null
  compliance_warning: string | null
  upsell_hint: string | null
  translation_en: string | null
  knowledge_hits: KnowledgeHit[]
}
export interface CopilotSummary {
  summary: string
  key_points: string[]
  action_items: string[]
  sentiment: string
}

export interface SentimentDay {
  day: string
  positive: number
  neutral: number
  negative: number
  total: number
  score: number
}
export interface IntentCount {
  intent: string
  count: number
}
export interface ScoreFactor {
  factor: string
  points: number
}
export interface ScoreResult {
  score: number
  level: "low" | "medium" | "high"
  factors: ScoreFactor[]
}
export interface CustomerScore {
  customer_id: string
  name: string | null
  phone: string | null
  calls: number
  last_contact: string
  churn_risk: ScoreResult
  buying_intent: ScoreResult
}
export interface ComplaintItem {
  call_id: string
  customer_id: string | null
  customer_name: string | null
  created_at: string
  summary: string | null
  intent: string | null
  sentiment: string | null
  outcome: string | null
  severity: "high" | "medium" | "low"
  reasons: string[]
}
export interface Complaints {
  counts: Record<"high" | "medium" | "low", number>
  items: ComplaintItem[]
}
export interface JourneyEvent {
  type: "call" | "whatsapp" | "ticket" | "payment"
  at: string
  title: string
  detail: string | null
  sentiment: string | null
  reference_id: string
}
export interface RepeatCaller {
  phone: string
  customer_id: string | null
  customer_name: string | null
  call_count: number
  complaint_count: number
  last_call: string
}
export interface CustomerValue {
  customer_id: string
  name: string
  net_paise: number
  payments: number
  last_payment: string | null
}
export interface AgentStat {
  agent_id: string
  name: string
  calls: number
  completed: number
  aht_seconds: number | null
  resolution_rate: number | null
  escalation_rate: number | null
  avg_qa_score: number | null
  qa_scored_calls: number
}
export interface HumanAgentStat {
  user_id: string
  name: string
  calls: number
  completed: number
  aht_seconds: number | null
  resolution_rate: number | null
  positive_calls: number
  negative_calls: number
  avg_qa_score: number | null
}
export interface CampaignStat {
  campaign_id: string
  name: string
  channel: string
  status: string
  contacts: number
  attempted: number
  calls: number
  connected: number
  qualified: number
  converted: number
  connect_rate: number | null
  conversion_rate: number | null
}
export interface AIStats {
  days: number
  ai_calls: number
  completed: number
  failed_calls: number
  analysed_calls: number
  resolution_rate: number | null
  escalation_rate: number | null
  failure_rate: number | null
  total_minutes: number
  cost_paise_per_minute: number
  total_cost_paise: number
  cost_per_call_paise: number | null
  daily: { day: string; calls: number; resolved: number; escalated: number }[]
}
export interface ForecastResponse {
  window_weeks: number
  history_calls: number
  aht_seconds: number | null
  aht_source: "override" | "measured" | null
  assumptions: {
    target_service_level: number
    answer_seconds: number
    max_occupancy: number
    method: string
  }
  forecast: { date: string; weekday: string; hourly: number[]; total: number }[]
  staffing:
    | { date: string; weekday: string; hourly_agents: number[]; peak_agents: number }[]
    | null
}
export interface SearchHit {
  call_id: string
  created_at: string
  direction: string
  customer_name: string | null
  from_number: string | null
  sentiment: string | null
  outcome: string | null
  match_count: number
  speaker: "caller" | "agent" | null
  snippet: { before: string; match: string; after: string } | null
}

const get = async <T>(url: string, params?: Record<string, unknown>) =>
  (await apiClient.get<T>(`/insights${url}`, { params })).data

export const apiGetQASummary = (days = 30) => get<QASummary>("/qa/summary", { days })
export const apiListQAScores = (params: { limit?: number; offset?: number; max_overall?: number }) =>
  get<QAScoreListItem[]>("/qa/scores", params)
export const apiGetQAScore = (callId: string) => get<QAScore>(`/qa/scores/${callId}`)
export const apiRescoreCall = async (callId: string, scorecardId?: string | null) =>
  (await apiClient.post<QAScore>(`/insights/qa/scores/${callId}/rescore`, { scorecard_id: scorecardId ?? null })).data
export const apiListScorecards = () => get<Scorecard[]>("/qa/scorecards")
export const apiCreateScorecard = async (data: ScorecardInput) =>
  (await apiClient.post<Scorecard>("/insights/qa/scorecards", data)).data
export const apiUpdateScorecard = async (id: string, data: Partial<ScorecardInput>) =>
  (await apiClient.patch<Scorecard>(`/insights/qa/scorecards/${id}`, data)).data
export const apiDeleteScorecard = async (id: string) => {
  await apiClient.delete(`/insights/qa/scorecards/${id}`)
}

export const apiCopilotSuggest = async (data: {
  caller_text: string
  call_id?: string | null
  conversation?: CopilotTurn[]
}) => (await apiClient.post<CopilotSuggestion>("/insights/copilot/suggest", data)).data
export const apiCopilotSummarize = async (data: { call_id?: string | null; conversation?: CopilotTurn[] }) =>
  (await apiClient.post<CopilotSummary>("/insights/copilot/summarize", data)).data

export const apiSentimentTrend = (days = 30) => get<SentimentDay[]>("/cx/sentiment-trend", { days })
export const apiIntentDistribution = (days = 30) => get<IntentCount[]>("/cx/intents", { days })
export const apiComplaints = (days = 30) => get<Complaints>("/cx/complaints", { days })
export const apiCustomerScores = (sort: "churn" | "buying") =>
  get<CustomerScore[]>("/cx/customer-scores", { sort })
export const apiCustomerJourney = (id: string) => get<JourneyEvent[]>(`/cx/customers/${id}/journey`)
export const apiRepeatCallers = (days = 30) => get<RepeatCaller[]>("/cx/repeat-callers", { days })
export const apiCustomerValue = () => get<CustomerValue[]>("/cx/customer-value")

export const apiAgentStats = (days = 30) => get<AgentStat[]>("/analytics/agents", { days })
export const apiHumanAgentStats = (days = 30) =>
  get<HumanAgentStat[]>("/analytics/human-agents", { days })
export const apiCampaignStats = () => get<CampaignStat[]>("/analytics/campaigns")
export const apiAIStats = (days = 30) => get<AIStats>("/analytics/ai", { days })
export const apiForecast = (tzOffsetMinutes: number, ahtSeconds?: number) =>
  get<ForecastResponse>("/analytics/forecast", {
    tz_offset_minutes: tzOffsetMinutes,
    aht_seconds: ahtSeconds,
  })
export const apiSearchTranscripts = (q: string) => get<SearchHit[]>("/search", { q })
