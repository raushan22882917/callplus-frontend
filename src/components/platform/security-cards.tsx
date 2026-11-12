"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Database, Download, EyeOff, Globe, LogIn, Trash2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { apiGetCustomers } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiDeleteSsoConfig,
  apiEraseCustomer,
  apiExportCustomerData,
  apiGetRetention,
  apiGetSecuritySettings,
  apiGetSsoConfig,
  apiPutSsoConfig,
  apiRunRetention,
  apiUpdateRetention,
  apiUpdateSecuritySettings,
} from "@/lib/api/platform"
import { formatDate } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"

function CardTitleRow({ icon: Icon, title, description }: { icon: typeof Globe; title: string; description: string }) {
  return (
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-base">
        <Icon className="h-4 w-4" /> {title}
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
  )
}

export function AccessCard() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ["security-settings"], queryFn: apiGetSecuritySettings })
  const [text, setText] = useState("")
  useEffect(() => {
    if (q.data) setText(q.data.ip_allowlist.join("\n"))
  }, [q.data])

  const save = useMutation({
    mutationFn: (entries: string[]) => apiUpdateSecuritySettings({ ip_allowlist: entries }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["security-settings"] })
      toast.success("IP allowlist saved")
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })

  return (
    <Card>
      <CardTitleRow
        icon={Globe}
        title="IP allowlist"
        description="Only requests from these IP addresses or CIDR ranges can use this workspace (sessions and API keys). Leave empty to allow any address."
      />
      <CardContent className="space-y-3">
        {q.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : q.isError ? (
          <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>
        ) : (
          <>
            <Textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={"203.0.113.7\n10.0.0.0/8"}
              className="font-mono text-sm"
              aria-label="Allowed IP addresses, one per line"
            />
            <p className="text-xs text-muted-foreground">
              One entry per line. Your current IP: <code>{q.data?.your_ip ?? "unknown"}</code>. Your address must be
              in the list, so you cannot lock yourself out.
            </p>
            <Button
              onClick={() => save.mutate(text.split(/[\s,]+/).filter(Boolean))}
              disabled={save.isPending}
            >
              {save.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
              Save allowlist
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function PrivacyCard() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ["security-settings"], queryFn: apiGetSecuritySettings })
  const save = useMutation({
    mutationFn: apiUpdateSecuritySettings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["security-settings"] })
      toast.success("Privacy settings updated")
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const rows = [
    {
      key: "mask_pii" as const,
      title: "Mask PII in transcripts and call data",
      desc: "Phone numbers, emails, Aadhaar and card numbers are masked in call summaries, transcripts and customer emails for everyone.",
    },
    {
      key: "mask_phone_non_admin" as const,
      title: "Mask phone numbers for non-admin roles",
      desc: "Only Owners and Admins see full phone numbers; other roles see +**********42.",
    },
  ]
  return (
    <Card>
      <CardTitleRow icon={EyeOff} title="PII masking" description="Limit exposure of personal data in the dashboard and API responses." />
      <CardContent className="space-y-4">
        {q.isLoading && <Skeleton className="h-20 w-full" />}
        {q.isError && <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>}
        {q.data &&
          rows.map((r) => (
            <div key={r.key} className="flex items-start justify-between gap-4">
              <div>
                <Label className="text-sm">{r.title}</Label>
                <p className="text-xs text-muted-foreground">{r.desc}</p>
              </div>
              <Switch
                checked={q.data[r.key]}
                disabled={save.isPending}
                onCheckedChange={(v) => save.mutate({ [r.key]: v })}
                aria-label={r.title}
              />
            </div>
          ))}
      </CardContent>
    </Card>
  )
}

export function RetentionCard() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ["retention"], queryFn: apiGetRetention })
  const [enabled, setEnabled] = useState(false)
  const [transcriptDays, setTranscriptDays] = useState("")
  const [recordingDays, setRecordingDays] = useState("")
  const [leadDays, setLeadDays] = useState("")
  useEffect(() => {
    if (q.data) {
      setEnabled(q.data.enabled)
      setTranscriptDays(q.data.transcript_days?.toString() ?? "")
      setRecordingDays(q.data.recording_days?.toString() ?? "")
      setLeadDays(q.data.lead_days?.toString() ?? "")
    }
  }, [q.data])

  const toNum = (v: string) => (v.trim() ? parseInt(v, 10) : null)
  const save = useMutation({
    mutationFn: () =>
      apiUpdateRetention({
        enabled,
        transcript_days: toNum(transcriptDays),
        recording_days: toNum(recordingDays),
        lead_days: toNum(leadDays),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["retention"] })
      toast.success("Retention policy saved")
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const run = useMutation({
    mutationFn: apiRunRetention,
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["retention"] })
      toast.success(
        `Purged ${r.transcripts_deleted} transcript messages, deleted ${r.recordings_cleared} recordings and ${r.leads_deleted} old enquiries`,
      )
      if (r.recordings_failed) toast.warning(`${r.recordings_failed} recording(s) could not be deleted yet; they will be retried`)
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })

  return (
    <Card>
      <CardTitleRow
        icon={Database}
        title="Data retention"
        description="Automatically delete call transcripts, recordings (the audio itself) and website-chat enquiries older than N days. A daily job enforces the policy; deletion is permanent."
      />
      <CardContent className="space-y-4">
        {q.isLoading && <Skeleton className="h-24 w-full" />}
        {q.isError && <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>}
        {q.data && (
          <>
            <div className="flex items-center gap-3">
              <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Enable retention policy" id="ret-enabled" />
              <Label htmlFor="ret-enabled">Enforce retention policy</Label>
            </div>
            <div className="grid max-w-xl grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ret-t">Transcripts (days)</Label>
                <Input id="ret-t" type="number" min={1} max={3650} value={transcriptDays} onChange={(e) => setTranscriptDays(e.target.value)} placeholder="Keep forever" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ret-r">Recordings (days)</Label>
                <Input id="ret-r" type="number" min={1} max={3650} value={recordingDays} onChange={(e) => setRecordingDays(e.target.value)} placeholder="Keep forever" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ret-l">Enquiries (days)</Label>
                <Input id="ret-l" type="number" min={1} max={3650} value={leadDays} onChange={(e) => setLeadDays(e.target.value)} placeholder="Keep forever" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Last run: {q.data.last_purged_at ? formatDate(q.data.last_purged_at) : "never"}
              {q.data.last_purged_at &&
                ` (${q.data.last_purge_summary.transcripts_deleted ?? 0} messages, ${q.data.last_purge_summary.recordings_cleared ?? 0} recordings, ${q.data.last_purge_summary.leads_deleted ?? 0} enquiries)`}
            </p>
            <div className="flex gap-2">
              <Button onClick={() => save.mutate()} disabled={save.isPending}>
                {save.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
                Save policy
              </Button>
              <Button variant="outline" onClick={() => run.mutate()} disabled={!q.data.enabled || run.isPending}>
                {run.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
                Run now
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function SsoCard() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ["sso-config"], queryFn: apiGetSsoConfig })
  const [issuer, setIssuer] = useState("")
  const [clientId, setClientId] = useState("")
  const [secret, setSecret] = useState("")
  const [role, setRole] = useState("AGENT")
  const [domains, setDomains] = useState("")
  const [enabled, setEnabled] = useState(true)
  useEffect(() => {
    if (q.data) {
      setIssuer(q.data.issuer)
      setClientId(q.data.client_id)
      setRole(q.data.default_role_name)
      setDomains(q.data.allowed_email_domains.join(", "))
      setEnabled(q.data.enabled)
    }
  }, [q.data])

  const save = useMutation({
    mutationFn: () =>
      apiPutSsoConfig({
        enabled,
        issuer: issuer.trim(),
        client_id: clientId.trim(),
        client_secret: secret || undefined,
        default_role_name: role,
        allowed_email_domains: domains.split(/[\s,]+/).filter(Boolean),
      }),
    onSuccess: () => {
      setSecret("")
      qc.invalidateQueries({ queryKey: ["sso-config"] })
      toast.success("SSO configuration saved")
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const remove = useMutation({
    mutationFn: apiDeleteSsoConfig,
    onSuccess: () => {
      setIssuer("")
      setClientId("")
      qc.invalidateQueries({ queryKey: ["sso-config"] })
      toast.success("SSO removed")
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })

  return (
    <Card>
      <CardTitleRow
        icon={LogIn}
        title="Single sign-on (OIDC)"
        description="Let your team sign in with your identity provider (Okta, Azure AD, Google Workspace, Auth0 ...) using the authorization-code flow."
      />
      <CardContent className="space-y-4">
        {q.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <>
            {q.data && (
              <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-xs">
                <div>
                  Redirect URI (register this in your IdP): <code className="break-all">{q.data.redirect_uri}</code>
                </div>
                <div>
                  Login URL: <code className="break-all">{q.data.login_url}</code>
                </div>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="sso-issuer">Issuer URL</Label>
                <Input id="sso-issuer" value={issuer} onChange={(e) => setIssuer(e.target.value)} placeholder="https://your-idp.example.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sso-cid">Client ID</Label>
                <Input id="sso-cid" value={clientId} onChange={(e) => setClientId(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sso-secret">Client secret</Label>
                <Input
                  id="sso-secret"
                  type="password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder={q.data?.has_client_secret ? "Stored (leave blank to keep)" : ""}
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sso-role">Role for new users</Label>
                <select id="sso-role" className={selectClass} value={role} onChange={(e) => setRole(e.target.value)}>
                  {["AGENT", "SUPERVISOR", "ANALYST", "MANAGER", "BILLING", "ADMIN"].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sso-domains">Allowed email domains (optional)</Label>
                <Input id="sso-domains" value={domains} onChange={(e) => setDomains(e.target.value)} placeholder="acme.com, acme.co.uk" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={enabled} onCheckedChange={setEnabled} id="sso-enabled" aria-label="SSO enabled" />
              <Label htmlFor="sso-enabled">Enabled</Label>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => save.mutate()} disabled={!issuer || !clientId || (!q.data && !secret) || save.isPending}>
                {save.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
                Save SSO
              </Button>
              {q.data && (
                <Button variant="outline" onClick={() => remove.mutate()} disabled={remove.isPending}>
                  Remove
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function DataRightsCard() {
  const customers = useQuery({ queryKey: ["customers", "all-200"], queryFn: () => apiGetCustomers(200, 0) })
  const [customerId, setCustomerId] = useState("")
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmText, setConfirmText] = useState("")
  const selected = customers.data?.find((c) => c.id === customerId)

  const exportMutation = useMutation({
    mutationFn: () => apiExportCustomerData(customerId),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `customer-${customerId}.zip`
      a.click()
      URL.revokeObjectURL(url)
      toast.success("Export downloaded")
    },
    onError: (e) => toast.error(getApiErrorMessage(e, "Export failed")),
  })
  const eraseMutation = useMutation({
    mutationFn: () => apiEraseCustomer(customerId),
    onSuccess: (r) => {
      const total = Object.values(r.deleted).reduce((a, b) => a + b, 0)
      toast.success(`Erased customer and ${total - 1} related records`)
      setConfirmOpen(false)
      setConfirmText("")
      setCustomerId("")
      customers.refetch()
    },
    onError: (e) => toast.error(getApiErrorMessage(e, "Erasure failed")),
  })

  return (
    <Card>
      <CardTitleRow
        icon={Download}
        title="Data export and erasure"
        description="Download everything stored about a customer (JSON and CSV in a zip), or permanently erase them with all calls, messages and tickets. Both actions are audit-logged."
      />
      <CardContent className="space-y-3">
        <div className="max-w-md space-y-1.5">
          <Label htmlFor="dr-customer">Customer</Label>
          <select id="dr-customer" className={selectClass} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">{customers.isLoading ? "Loading..." : "Select a customer"}</option>
            {customers.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `(${c.phone})` : ""}
              </option>
            ))}
          </select>
          {customers.isError && <p className="text-xs text-destructive">{getApiErrorMessage(customers.error)}</p>}
          {customers.data?.length === 0 && <p className="text-xs text-muted-foreground">No customers yet.</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={!customerId || exportMutation.isPending} onClick={() => exportMutation.mutate()}>
            {exportMutation.isPending ? <Spinner className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Export data
          </Button>
          <Button variant="destructive" disabled={!customerId} onClick={() => setConfirmOpen(true)}>
            <Trash2 className="mr-2 h-4 w-4" /> Erase customer
          </Button>
        </div>
      </CardContent>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Permanently erase {selected?.name}?</DialogTitle>
            <DialogDescription>
              This deletes the customer, their calls, transcripts, conversations, activity and tickets. It cannot be
              undone. Payment records are kept but unlinked.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="erase-confirm">Type ERASE to confirm</Label>
            <Input id="erase-confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={confirmText !== "ERASE" || eraseMutation.isPending} onClick={() => eraseMutation.mutate()}>
              {eraseMutation.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
              Erase permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
