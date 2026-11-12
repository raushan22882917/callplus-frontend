"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Mail } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"
import {
  apiConnectSmtpMailbox,
  apiDisconnectMailbox,
  apiGetMailbox,
  apiUseOAuthMailbox,
  startMailboxOAuth,
} from "@/lib/api/mailbox"
import { OAUTH_ERROR_MESSAGES } from "@/lib/api/oauth"

export function MailboxCard({ canManage }: { canManage: boolean }) {
  const queryClient = useQueryClient()
  const mailbox = useQuery({ queryKey: ["email-mailbox"], queryFn: apiGetMailbox })
  const [openSmtp, setOpenSmtp] = useState(false)
  const [fromEmail, setFromEmail] = useState("")
  const [fromName, setFromName] = useState("")
  const [smtpHost, setSmtpHost] = useState("")
  const [smtpPort, setSmtpPort] = useState("587")
  const [smtpUser, setSmtpUser] = useState("")
  const [smtpPassword, setSmtpPassword] = useState("")
  const [smtpTls, setSmtpTls] = useState(true)
  const [imapHost, setImapHost] = useState("")
  const [imapPort, setImapPort] = useState("993")
  const [imapUser, setImapUser] = useState("")
  const [imapPassword, setImapPassword] = useState("")
  const [imapSsl, setImapSsl] = useState(true)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const connected = params.get("connected")
    const error = params.get("error")
    if (!connected && !error) return
    if (connected === "gmail" || connected === "microsoft") {
      toast.success(connected === "gmail" ? "Gmail connected" : "Microsoft connected")
      queryClient.invalidateQueries({ queryKey: ["email-mailbox"] })
    } else if (error) {
      toast.error(OAUTH_ERROR_MESSAGES[error] ?? "Could not connect the mailbox")
    }
    params.delete("connected")
    params.delete("error")
    params.delete("error_description")
    params.delete("provider")
    const rest = params.toString()
    window.history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : ""))
  }, [queryClient])

  const box = mailbox.data
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["email-mailbox"] })

  const useOAuth = useMutation({
    mutationFn: (mode: "gmail" | "microsoft") => apiUseOAuthMailbox(mode),
    onSuccess: (next) => {
      toast.success(`Sending from ${next.from_email}`)
      refresh()
    },
    onError: (err: ApiErrorLike) => toast.error("Could not use that mailbox", { description: getApiErrorMessage(err) }),
  })

  const saveSmtp = useMutation({
    mutationFn: () =>
      apiConnectSmtpMailbox({
        from_email: fromEmail.trim(),
        from_name: fromName.trim() || null,
        smtp_host: smtpHost.trim(),
        smtp_port: Number(smtpPort) || 587,
        smtp_username: smtpUser.trim(),
        smtp_password: smtpPassword || null,
        smtp_use_tls: smtpTls,
        imap_host: imapHost.trim() || null,
        imap_port: Number(imapPort) || 993,
        imap_username: imapUser.trim() || null,
        imap_password: imapPassword || null,
        imap_use_ssl: imapSsl,
      }),
    onSuccess: (next) => {
      toast.success(`Connected ${next.from_email}`)
      setSmtpPassword("")
      setImapPassword("")
      setOpenSmtp(false)
      refresh()
    },
    onError: (err: ApiErrorLike) => toast.error("Could not connect", { description: getApiErrorMessage(err) }),
  })

  const disconnect = useMutation({
    mutationFn: apiDisconnectMailbox,
    onSuccess: () => {
      toast.success("Mailbox disconnected")
      refresh()
    },
    onError: (err: ApiErrorLike) => toast.error(getApiErrorMessage(err, "Could not disconnect")),
  })

  const connect = async (provider: "gmail" | "microsoft") => {
    const already = provider === "gmail" ? box?.gmail_connected : box?.microsoft_connected
    if (already) {
      useOAuth.mutate(provider)
      return
    }
    try {
      await startMailboxOAuth(provider)
    } catch (err) {
      toast.error("Could not start sign-in", { description: getApiErrorMessage(err as ApiErrorLike) })
    }
  }

  return (
    <section className="mb-4 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Mail className="h-4 w-4" /> Sending mailbox
          </h2>
          <p className="mt-1 text-sm text-stone-600">Sign in with Gmail or Microsoft, or use your own mail server.</p>
        </div>
        {box?.status === "connected" && box.from_email && (
          <div className="text-right text-[13px]">
            <p className="font-medium text-stone-900">{box.from_name ? `${box.from_name} ` : ""}{box.from_email}</p>
            <p className="text-stone-500">{box.mode === "smtp" ? "SMTP" : box.mode === "gmail" ? "Gmail" : "Microsoft"} · connected</p>
          </div>
        )}
        {box?.last_error && box.status !== "connected" && (
          <p className="max-w-xs text-[13px] text-red-700">{box.last_error}</p>
        )}
        {box?.last_error && box.status === "connected" && (
          <p className="max-w-xs text-[13px] text-amber-700">{box.last_error}</p>
        )}
      </div>

      {canManage && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!box?.gmail_configured || useOAuth.isPending}
            onClick={() => connect("gmail")}
          >
            {box?.gmail_connected ? "Send with Gmail" : "Connect Gmail"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!box?.microsoft_configured || useOAuth.isPending}
            onClick={() => connect("microsoft")}
          >
            {box?.microsoft_connected ? "Send with Microsoft" : "Connect Microsoft"}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setOpenSmtp((v) => !v)}>
            {openSmtp ? "Hide mail server" : "Enter SMTP and IMAP"}
          </Button>
          {box?.from_email && (
            <Button type="button" size="sm" variant="ghost" disabled={disconnect.isPending} onClick={() => disconnect.mutate()}>
              Disconnect
            </Button>
          )}
        </div>
      )}

      {box && !box.gmail_configured && !box.microsoft_configured && canManage && (
        <p className="mt-2 text-[12px] text-stone-500">
          Gmail and Microsoft sign-in need the platform apps. Until those are added, use your mail server.
        </p>
      )}

      {openSmtp && canManage && (
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            saveSmtp.mutate()
          }}
        >
          <Field label="From email">
            <Input type="email" required value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} placeholder="hello@yourbusiness.com" />
          </Field>
          <Field label="From name">
            <Input value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder="Your Business" />
          </Field>
          <Field label="SMTP host">
            <Input required value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} placeholder="smtp.gmail.com" />
          </Field>
          <Field label="SMTP port">
            <Input required value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} />
          </Field>
          <Field label="SMTP username">
            <Input required value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} />
          </Field>
          <Field label="SMTP password">
            <Input type="password" value={smtpPassword} onChange={(e) => setSmtpPassword(e.target.value)} placeholder={box?.mode === "smtp" ? "Leave blank to keep the saved password" : ""} />
          </Field>
          <label className="flex items-center gap-2 text-[13px] text-stone-700">
            <input type="checkbox" checked={smtpTls} onChange={(e) => setSmtpTls(e.target.checked)} />
            Use TLS (port 587). Port 465 uses SSL instead.
          </label>
          <div className="sm:col-span-2 border-t border-stone-200 pt-3 text-[12px] text-stone-500">
            IMAP is how replies arrive. Leave it blank if you only want to send.
          </div>
          <Field label="IMAP host">
            <Input value={imapHost} onChange={(e) => setImapHost(e.target.value)} placeholder="imap.gmail.com" />
          </Field>
          <Field label="IMAP port">
            <Input value={imapPort} onChange={(e) => setImapPort(e.target.value)} />
          </Field>
          <Field label="IMAP username">
            <Input value={imapUser} onChange={(e) => setImapUser(e.target.value)} placeholder="Same as SMTP if blank" />
          </Field>
          <Field label="IMAP password">
            <Input type="password" value={imapPassword} onChange={(e) => setImapPassword(e.target.value)} />
          </Field>
          <label className="flex items-center gap-2 text-[13px] text-stone-700">
            <input type="checkbox" checked={imapSsl} onChange={(e) => setImapSsl(e.target.checked)} />
            IMAP over SSL
          </label>
          <div className="flex items-end">
            <Button type="submit" size="sm" disabled={saveSmtp.isPending}>
              {saveSmtp.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Check and connect
            </Button>
          </div>
        </form>
      )}
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  )
}
