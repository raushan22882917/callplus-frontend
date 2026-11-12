"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ExternalLink, Send } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { IntegrationCard } from "@/components/integrations/hub/integration-card"
import { apiConnectEmailSender, apiDeleteIntegration } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import type { HealthResult } from "@/lib/api/connection-health"
import type { HubStatus } from "@/lib/integrations-hub"
import type { Integration } from "@/lib/types/api"

type Provider = "resend" | "brevo"
const HELP: Record<Provider, { name: string; where: string; url: string; placeholder: string }> = {
  resend: { name: "Resend", where: "Resend dashboard, API Keys. The sender's domain must be added and verified under Domains.", url: "https://resend.com/api-keys", placeholder: "re_..." },
  brevo: { name: "Brevo", where: "Brevo, SMTP and API, API keys. The sender address must be added and active under Senders.", url: "https://app.brevo.com/settings/keys/api", placeholder: "xkeysib-..." },
}

/** The workspace's own Resend or Brevo account for customer email. Checked live, stored encrypted, used for campaigns and replies. */
export function EmailSenderCard({ integration, status, verification, canManage }: { integration?: Integration; status: HubStatus; verification?: HealthResult; canManage: boolean }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [provider, setProvider] = useState<Provider>("resend")
  const [key, setKey] = useState("")
  const [fromEmail, setFromEmail] = useState("")
  const [fromName, setFromName] = useState("")
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["integrations"] })
    qc.invalidateQueries({ queryKey: ["connection-health"] })
  }
  const connect = useMutation({
    mutationFn: () => apiConnectEmailSender({ provider, api_key: key.trim(), from_email: fromEmail.trim(), from_name: fromName.trim() || undefined }),
    onSuccess: () => {
      toast.success(`${HELP[provider].name} connected`, { description: "Customer email now goes out from your own account." })
      setKey("")
      setOpen(false)
      refresh()
    },
    onError: (e) => toast.error("Could not connect", { description: getApiErrorMessage(e) }),
  })
  const disconnect = useMutation({
    mutationFn: () => apiDeleteIntegration("email_sender"),
    onSuccess: () => {
      toast.success("Email sending key removed")
      refresh()
    },
    onError: (e) => toast.error("Could not remove it", { description: getApiErrorMessage(e) }),
  })
  const cfg = (integration?.config ?? {}) as { provider?: Provider; from_email?: string; from_name?: string }
  const ready = key.trim().length >= 8 && /\S+@\S+\.\S+/.test(fromEmail)
  return (
    <>
      <IntegrationCard
        id="email_sender"
        icon={Send}
        tint="bg-violet-100 text-violet-700"
        name="Email sending key"
        tag="Resend or Brevo"
        status={status}
        verification={verification}
        note="Your key is stored encrypted and used only to send your workspace's customer email."
        actions={
          !canManage ? null : integration ? (
            <>
              <Button size="sm" variant="outline" className="text-xs" onClick={() => { setProvider(cfg.provider ?? "resend"); setFromEmail(cfg.from_email ?? ""); setFromName(cfg.from_name ?? ""); setOpen(true) }}>
                Replace key
              </Button>
              <Button size="sm" variant="ghost" className="text-xs text-destructive hover:text-destructive" disabled={disconnect.isPending} onClick={() => confirm("Remove your email sending key? Customer email will use the connected mailbox or the platform's sender.") && disconnect.mutate()}>
                Remove
              </Button>
            </>
          ) : (
            <Button size="sm" className="text-xs" onClick={() => setOpen(true)}>Add my key</Button>
          )
        }
      >
        <p>Send campaign, follow-up and reply emails from your own Resend or Brevo account and your own address, so replies and reputation are yours.</p>
        {integration && cfg.from_email ? (
          <p className="text-[12px] text-stone-700">
            Sending as <span className="font-medium">{cfg.from_name ? `${cfg.from_name} <${cfg.from_email}>` : cfg.from_email}</span> through {cfg.provider ? HELP[cfg.provider].name : "your account"}.
          </p>
        ) : null}
      </IntegrationCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={(e) => { e.preventDefault(); if (ready) connect.mutate() }}>
            <DialogHeader>
              <DialogTitle>Email sending key</DialogTitle>
              <DialogDescription className="text-xs">
                {HELP[provider].where}{" "}
                <a href={HELP[provider].url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--link)] hover:underline">
                  Open {HELP[provider].name} <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="es-provider" className="text-xs">Provider</Label>
                <select id="es-provider" value={provider} onChange={(e) => setProvider(e.target.value as Provider)} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-xs text-foreground">
                  <option value="resend">Resend</option>
                  <option value="brevo">Brevo</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="es-key" className="text-xs">API key *</Label>
                <Input id="es-key" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={HELP[provider].placeholder} className="font-mono text-xs" autoComplete="off" required />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="es-from" className="text-xs">Send from *</Label>
                  <Input id="es-from" type="email" value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} placeholder="hello@yourshop.com" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="es-name" className="text-xs">Sender name</Label>
                  <Input id="es-name" value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder="Your Shop" maxLength={80} />
                </div>
              </div>
              <p className="text-[11.5px] text-muted-foreground">We check the key and the address with {HELP[provider].name} before saving. The key is stored encrypted and never shown again.</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="text-xs" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" className="text-xs" disabled={!ready || connect.isPending}>
                {connect.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                {connect.isPending ? "Checking..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
