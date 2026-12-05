import { apiClient } from "@/lib/api/client"

/** Integrations > SMS: texting through Vobiz (the workspace's own account, or CallPlus's). */
export interface SmsSetup {
  account: "own" | "platform" | null
  enabled: boolean
  sender: string | null
  sender_is_header: boolean
  dlt_entity_id: string | null
  dlt_header_id: string | null
  dlt_template_id: string | null
  numbers: string[]
  replies: boolean
  message: string | null
}

export interface SmsSetupInput {
  enabled: boolean
  sender: string
  dlt_entity_id?: string | null
  dlt_header_id?: string | null
  dlt_template_id?: string | null
}

export const apiGetSmsSetup = async () => (await apiClient.get<SmsSetup>("/integrations/sms")).data

export const apiSaveSmsSetup = async (body: SmsSetupInput) => (await apiClient.put<SmsSetup>("/integrations/sms", body)).data

export const apiSendTestSms = async (body: { to: string; text?: string }) =>
  (await apiClient.post<{ sent: boolean; message_id: string }>("/integrations/sms/test", body)).data
