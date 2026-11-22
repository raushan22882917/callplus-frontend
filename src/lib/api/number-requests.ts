import { apiClient } from "@/lib/api/client"

/**
 * A business asking CallPlus for a phone number. A super admin assigns one of the platform's Exotel numbers,
 * or declines. Businesses can still connect their own Exotel account and add their own number instead.
 */
export type NumberRequestStatus = "pending" | "assigned" | "declined" | "cancelled"

export interface NumberRequest {
  id: string
  /** Kept as a string so a new status from the server never breaks the page. */
  status: NumberRequestStatus | string
  note: string | null
  admin_note: string | null
  phone_number: string | null
  created_at: string
  resolved_at: string | null
}

/** 422 on the Free plan or when the plan's number limit is reached; 409 when a request is already pending. */
export async function apiRequestNumber(note: string | null): Promise<NumberRequest> {
  const res = await apiClient.post<NumberRequest>("/phone-numbers/requests", { note })
  return res.data
}

/** Newest first. */
export async function apiListNumberRequests(): Promise<NumberRequest[]> {
  const res = await apiClient.get<NumberRequest[]>("/phone-numbers/requests")
  return res.data
}

export async function apiCancelNumberRequest(id: string): Promise<NumberRequest> {
  const res = await apiClient.post<NumberRequest>(`/phone-numbers/requests/${id}/cancel`)
  return res.data
}

/** Removes a number. A number provided by CallPlus goes back to CallPlus's pool. */
export async function apiDeletePhoneNumber(id: string): Promise<void> {
  await apiClient.delete(`/phone-numbers/${id}`)
}
