"use client"

import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { BadgeCheck, MailX, ShieldCheck, UserMinus, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/app/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  REASON_LABEL,
  apiAddSuppression,
  apiListSuppressions,
  apiRecordEmailConsent,
  apiRemoveSuppression,
  canRemove,
  type SuppressionReason,
} from "@/lib/api/email-compliance"
import { getApiErrorMessage } from "@/lib/api/client"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn, formatDate } from "@/lib/utils"

const FILTERS: { value: SuppressionReason | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "unsubscribed", label: "Unsubscribed" },
  { value: "bounced", label: "Bounced" },
  { value: "complaint", label: "Reported spam" },
  { value: "manual", label: "Added by staff" },
]

const PILL: Record<SuppressionReason, string> = {
  unsubscribed: "bg-amber-100 text-amber-800",
  bounced: "bg-stone-200 text-stone-700",
  complaint: "bg-red-100 text-red-800",
  manual: "bg-blue-100 text-blue-800",
}

export default function EmailOptOutsPage() {
  const qc = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("campaigns.manage"))
  const [filter, setFilter] = useState<SuppressionReason | "">("")
  const [blockEmail, setBlockEmail] = useState("")
  const [consentEmail, setConsentEmail] = useState("")
  const [consentName, setConsentName] = useState("")
  const list = useQuery({ queryKey: ["email-suppressions"], queryFn: () => apiListSuppressions() })

  const rows = useMemo(() => list.data ?? [], [list.data])
  const counts = useMemo(() => {
    const out: Record<SuppressionReason, number> = { unsubscribed: 0, bounced: 0, complaint: 0, manual: 0 }
    for (const row of rows) out[row.reason] += 1
    return out
  }, [rows])
  const shown = filter ? rows.filter((r) => r.reason === filter) : rows

  const add = useMutation({
    mutationFn: () => apiAddSuppression(blockEmail.trim()),
    onSuccess: () => {
      toast.success("Address will not get marketing email")
      setBlockEmail("")
      qc.invalidateQueries({ queryKey: ["email-suppressions"] })
    },
    onError: (e) => toast.error("Couldn't add it", { description: getApiErrorMessage(e) }),
  })
  const remove = useMutation({
    mutationFn: (id: string) => apiRemoveSuppression(id),
    onSuccess: () => {
      toast.success("Removed from the list")
      qc.invalidateQueries({ queryKey: ["email-suppressions"] })
    },
    onError: (e) => toast.error("Couldn't remove it", { description: getApiErrorMessage(e) }),
  })
  const consent = useMutation({
    mutationFn: () => apiRecordEmailConsent(consentEmail.trim(), consentName.trim()),
    onSuccess: () => {
      toast.success("Consent recorded")
      setConsentEmail("")
      setConsentName("")
    },
    onError: (e) => toast.error("Couldn't record consent", { description: getApiErrorMessage(e) }),
  })

  const tiles: { label: string; value: number; tone: string }[] = [
    { label: "Do not email", value: rows.length, tone: "text-foreground" },
    { label: "Unsubscribed", value: counts.unsubscribed, tone: "text-amber-700" },
    { label: "Bounced", value: counts.bounced, tone: "text-stone-600" },
    { label: "Reported spam", value: counts.complaint, tone: "text-red-700" },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Opt-outs and consent" description="People who must not get marketing email, and who agreed to get it." />

      <section className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 to-transparent p-4 text-[13.5px] leading-relaxed text-stone-700">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/15 text-primary" aria-hidden>
          <ShieldCheck className="h-4 w-4" />
        </span>
        <p>
          Every marketing email has an unsubscribe link. When someone uses it, replies STOP on WhatsApp or SMS, or the email
          bounces or is reported as spam, the address is added here and no campaign will send to it again. An unsubscribe also
          stops WhatsApp, SMS and calls to the same customer.
        </p>
      </section>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-border bg-card px-4 py-3.5 shadow-[var(--shadow-card)]">
            <dt className="text-[12px] font-medium text-muted-foreground">{t.label}</dt>
            <dd className={cn("mt-1 text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums", t.tone)}>
              {list.isLoading ? <Skeleton className="h-6 w-10" /> : t.value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]" aria-labelledby="optout-list">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 id="optout-list" className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
            <MailX className="h-4 w-4 text-muted-foreground" /> Do not email
          </h2>
          <div role="group" aria-label="Filter by reason" className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <Button key={f.label} type="button" size="sm" variant={filter === f.value ? "default" : "outline"} className="h-7 rounded-full px-3 text-[12px]" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
                {f.label}
              </Button>
            ))}
          </div>
        </div>
        {list.isLoading ? (
          <Skeleton className="m-4 h-24" />
        ) : list.isError ? (
          <p className="p-4 text-sm text-destructive">{getApiErrorMessage(list.error)}</p>
        ) : shown.length > 0 ? (
          <ul className="divide-y divide-border">
            {shown.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-foreground/[0.03]">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-foreground/[0.07] text-[13px] font-semibold uppercase text-muted-foreground" aria-hidden>
                    {row.email.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-foreground">{row.email}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", PILL[row.reason])}>{REASON_LABEL[row.reason]}</span>
                      <span>{formatDate(row.created_at)}</span>
                    </span>
                  </span>
                </span>
                {canManage && canRemove(row.reason) ? (
                  <Button type="button" variant="ghost" size="sm" disabled={remove.isPending} onClick={() => remove.mutate(row.id)} aria-label={`Remove ${row.email}`}>
                    Remove
                  </Button>
                ) : row.reason === "unsubscribed" || row.reason === "complaint" ? (
                  <span className="text-[12px] text-muted-foreground">Their choice. Cannot be undone here.</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-100 text-emerald-700" aria-hidden>
              <BadgeCheck className="h-5 w-5" />
            </span>
            <p className="text-sm font-medium text-foreground">Nobody here yet</p>
            <p className="max-w-sm text-[12.5px] text-muted-foreground">Addresses appear here when someone unsubscribes, an email bounces, or you block one yourself.</p>
          </div>
        )}
      </section>

      {canManage ? (
        <div className="grid gap-4 md:grid-cols-2">
          <form
            className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
            onSubmit={(e) => {
              e.preventDefault()
              if (blockEmail.includes("@")) add.mutate()
            }}
          >
            <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
              <UserMinus className="h-4 w-4 text-muted-foreground" /> Block an address
            </h2>
            <p className="text-[12.5px] text-muted-foreground">It will not get marketing email again.</p>
            <div className="space-y-1.5">
              <Label htmlFor="block-email">Email address</Label>
              <Input id="block-email" type="email" value={blockEmail} onChange={(e) => setBlockEmail(e.target.value)} placeholder="name@example.com" />
            </div>
            <Button type="submit" variant="outline" disabled={!blockEmail.includes("@") || add.isPending}>Block</Button>
          </form>

          <form
            className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
            onSubmit={(e) => {
              e.preventDefault()
              if (consentEmail.includes("@")) consent.mutate()
            }}
          >
            <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
              <UserPlus className="h-4 w-4 text-muted-foreground" /> Record consent
            </h2>
            <p className="text-[12.5px] text-muted-foreground">Use when someone agreed to marketing email, on a form, in person or by phone.</p>
            <div className="space-y-1.5">
              <Label htmlFor="consent-email">Email address</Label>
              <Input id="consent-email" type="email" value={consentEmail} onChange={(e) => setConsentEmail(e.target.value)} placeholder="name@example.com" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="consent-name">Name (optional)</Label>
              <Input id="consent-name" value={consentName} onChange={(e) => setConsentName(e.target.value)} />
            </div>
            <Button type="submit" disabled={!consentEmail.includes("@") || consent.isPending}>Record consent</Button>
          </form>
        </div>
      ) : null}
    </div>
  )
}
