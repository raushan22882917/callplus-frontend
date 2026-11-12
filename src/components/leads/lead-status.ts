import type { LeadCallStatus } from "@/lib/types/api"

export const CALL_STATUS_LABEL: Record<LeadCallStatus, string> = {
  none: "No call asked",
  requested: "Waiting for a call",
  calling: "Calling",
  completed: "Spoke with them",
  no_answer: "No answer",
  failed: "Call failed",
  blocked: "Couldn't call",
}

export const CALL_STATUS_VARIANT: Record<LeadCallStatus, "secondary" | "success" | "warning" | "destructive"> = {
  none: "secondary",
  requested: "warning",
  calling: "warning",
  completed: "success",
  no_answer: "warning",
  failed: "destructive",
  blocked: "destructive",
}

/** Leads where a person should step in. */
export function needsFollowUp(status: LeadCallStatus): boolean {
  return status === "requested" || status === "no_answer" || status === "failed" || status === "blocked"
}

/** The "utm_source" key as "Source". */
export function utmLabel(key: string): string {
  const name = key.replace(/^utm_/, "")
  return name.charAt(0).toUpperCase() + name.slice(1)
}
