import { apiClient } from "@/lib/api/client"
import type { CallNotification, PostCallSettings } from "@/lib/types/api"

export async function apiGetPostCallSettings(): Promise<PostCallSettings> {
  return (await apiClient.get<PostCallSettings>("/post-call/settings")).data
}

export async function apiUpdatePostCallSettings(data: Partial<PostCallSettings>): Promise<PostCallSettings> {
  return (await apiClient.patch<PostCallSettings>("/post-call/settings", data)).data
}

export async function apiListPostCallLog(limit = 30): Promise<CallNotification[]> {
  return (await apiClient.get<CallNotification[]>("/post-call/log", { params: { limit } })).data
}
