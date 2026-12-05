"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { Mail, Server, type LucideIcon } from "lucide-react"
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
import { cn } from "@/lib/utils"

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
    if (connected === "gmail") {
      toast.success("Gmail connected")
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
    mutationFn: (mode: "gmail") => apiUseOAuthMailbox(mode),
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

  const connect = async () => {
    if (box?.gmail_connected) {
      useOAuth.mutate("gmail")
      return
    }
    try {
      await startMailboxOAuth("gmail")
    } catch (err) {
      toast.error("Could not start sign-in", { description: getApiErrorMessage(err as ApiErrorLike) })
    }
  }

  const connected = box?.status === "connected" && !!box.from_email
  const providerName = box?.mode === "smtp" ? "your mail server" : "Gmail"
  const [changing, setChanging] = useState(false)
  const showChoices = canManage && (!connected || changing)
  const nothingConfigured = !!box && !box.gmail_configured

  return (
    <section className="mb-5 overflow-hidden rounded-2xl border border-border bg-card" aria-label="Sending mailbox">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", connected ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-primary/12 text-primary")} aria-hidden>
          <Mail className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[14px] font-semibold text-foreground">Sending mailbox</h2>
            {mailbox.isLoading ? null : (
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium", connected ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-amber-500/15 text-amber-800 dark:text-amber-300")}>
                <span className={cn("h-1.5 w-1.5 rounded-full", connected ? "bg-emerald-500" : "bg-amber-500")} aria-hidden />
                {connected ? "Connected" : "Not connected"}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
            {connected ? (
              <>Sending as <span className="font-medium text-foreground">{box?.from_name ? `${box.from_name} <${box.from_email}>` : box?.from_email}</span> through {providerName}.</>
            ) : (
              "Pick where your campaign emails are sent from. Replies come back to your inbox."
            )}
          </p>
        </div>
        {canManage && connected && (
          <div className="flex items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" onClick={() => setChanging((v) => !v)} aria-expanded={changing}>
              {changing ? "Done" : "Change"}
            </Button>
            <Button type="button" size="sm" variant="ghost" className="text-muted-foreground" disabled={disconnect.isPending} onClick={() => disconnect.mutate()}>
              Disconnect
            </Button>
          </div>
        )}
      </div>

      {box?.last_error && (
        <p role="alert" className={cn("border-t px-4 py-2.5 text-[13px] sm:px-5", connected ? "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200" : "border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-300")}>
          {box.last_error}
        </p>
      )}

      {showChoices && (
        <div className="border-t border-border bg-background/60 px-4 py-4 sm:px-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Choice
              icon={Mail}
              title={box?.gmail_connected ? "Send with Gmail" : "Gmail"}
              detail="Sign in with Google. Nothing to copy or paste."
              unavailable={!!box && !box.gmail_configured ? "Not switched on for this platform yet" : null}
              busy={useOAuth.isPending}
              action={box?.gmail_connected ? "Use Gmail" : "Connect Gmail"}
              onClick={() => void connect()}
            />
            <Choice
              icon={Server}
              title="Your mail server"
              detail="SMTP for sending and IMAP for replies. Our servers can't use ports 25, 465 or 587, so this works only on an alternate port (Resend: 2587)."
              unavailable={null}
              action={openSmtp ? "Hide the form" : "Enter SMTP and IMAP"}
              onClick={() => setOpenSmtp((v) => !v)}
              pressed={openSmtp}
            />
          </div>
          <p className="mt-3 text-[12.5px] text-muted-foreground">
            {nothingConfigured ? "Google sign-in is not switched on yet. " : ""}
            The quickest option that always works: add a free Resend or Brevo sending key under{" "}
            <Link href="/integrations#int-email_sender" className="font-medium text-primary hover:underline">Integrations &gt; Email</Link>.
          </p>
        </div>
      )}

      {openSmtp && canManage && (
        <form
          className="grid gap-3 border-t border-border px-4 py-4 sm:grid-cols-2 sm:px-5"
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

function Choice({
  icon: Icon,
  title,
  detail,
  action,
  onClick,
  unavailable,
  busy,
  pressed,
}: {
  icon: LucideIcon
  title: string
  detail: string
  action: string
  onClick: () => void
  unavailable: string | null
  busy?: boolean
  pressed?: boolean
}) {
  return (
    <div className={cn("flex flex-col rounded-xl border bg-card p-3.5", pressed ? "border-primary" : "border-border", unavailable && "opacity-90")}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-foreground/[0.06] text-foreground" aria-hidden>
        <Icon className="h-4 w-4" strokeWidth={1.8} />
      </span>
      <p className="mt-2.5 text-[13.5px] font-medium text-foreground">{title}</p>
      <p className="mt-0.5 flex-1 text-[12.5px] leading-snug text-muted-foreground">{detail}</p>
      {unavailable ? (
        <p className="mt-3 rounded-lg bg-foreground/[0.05] px-2.5 py-1.5 text-[12px] text-muted-foreground">{unavailable}</p>
      ) : (
        <Button type="button" size="sm" variant="outline" className="mt-3 w-full" disabled={busy} onClick={onClick} aria-pressed={pressed}>
          {action}
        </Button>
      )}
    </div>
  )
}
