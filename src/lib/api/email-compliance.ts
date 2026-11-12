import { apiClient } from "@/lib/api/client"

export type SuppressionReason = "unsubscribed" | "bounced" | "complaint" | "manual"

export interface EmailSuppression {
  id: string
  email: string
  reason: SuppressionReason
  source: string
  detail: string | null
  created_at: string
}

export const apiListSuppressions = async (reason?: SuppressionReason) =>
  (await apiClient.get<EmailSuppression[]>("/email/suppressions", { params: reason ? { reason } : {} })).data
export const apiAddSuppression = async (email: string, detail?: string) =>
  (await apiClient.post<EmailSuppression>("/email/suppressions", { email, detail: detail || null })).data
export const apiRemoveSuppression = async (id: string) => {
  await apiClient.delete(`/email/suppressions/${id}`)
}
export const apiRecordEmailConsent = async (email: string, name?: string) =>
  (await apiClient.post<{ recorded: number }>("/email/consents", { email, name: name || null })).data

/** Unsubscribes and spam reports are the person's own choice, so staff cannot put them back. */
export const canRemove = (reason: SuppressionReason) => reason === "manual" || reason === "bounced"

export const REASON_LABEL: Record<SuppressionReason, string> = {
  unsubscribed: "Unsubscribed",
  bounced: "Bounced",
  complaint: "Reported spam",
  manual: "Added by staff",
}
