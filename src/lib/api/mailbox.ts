import { apiClient } from "@/lib/api/client"
import { apiOAuthAuthorize } from "@/lib/api/oauth"

export interface Mailbox {
  mode: "gmail" | "microsoft" | "smtp" | null
  from_email: string | null
  from_name: string | null
  status: "connected" | "error" | null
  last_error: string | null
  smtp_host: string | null
  smtp_port: number | null
  smtp_username: string | null
  smtp_use_tls: boolean
  imap_host: string | null
  imap_port: number | null
  imap_username: string | null
  imap_use_ssl: boolean
  has_imap: boolean
  gmail_connected: boolean
  microsoft_connected: boolean
  gmail_configured: boolean
  microsoft_configured: boolean
}

export interface SmtpMailboxInput {
  from_email: string
  from_name?: string | null
  smtp_host: string
  smtp_port: number
  smtp_username: string
  smtp_password?: string | null
  smtp_use_tls: boolean
  imap_host?: string | null
  imap_port?: number | null
  imap_username?: string | null
  imap_password?: string | null
  imap_use_ssl: boolean
}

export async function apiGetMailbox(): Promise<Mailbox> {
  const res = await apiClient.get<Mailbox>("/email-mailbox")
  return res.data
}

export async function apiConnectSmtpMailbox(data: SmtpMailboxInput): Promise<Mailbox> {
  const res = await apiClient.post<Mailbox>("/email-mailbox/smtp", data)
  return res.data
}

export async function apiUseOAuthMailbox(mode: "gmail" | "microsoft"): Promise<Mailbox> {
  const res = await apiClient.post<Mailbox>("/email-mailbox/use", { mode })
  return res.data
}

export async function apiDisconnectMailbox(): Promise<void> {
  await apiClient.delete("/email-mailbox")
}

export async function startMailboxOAuth(provider: "gmail" | "microsoft", returnUrl?: string): Promise<void> {
  const back = returnUrl ?? `${window.location.pathname}${window.location.search}`
  const { authorization_url } = await apiOAuthAuthorize(provider, { return_url: back || "/email" })
  window.location.href = authorization_url
}
