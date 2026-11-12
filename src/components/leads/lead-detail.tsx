"use client"

import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ExternalLink, Phone } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiCallWidgetLead, apiGetWidgetLead } from "@/lib/api/widget-leads"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatDate } from "@/lib/utils"
import { CALL_STATUS_LABEL, CALL_STATUS_VARIANT, utmLabel } from "./lead-status"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      <div className="space-y-1.5 text-sm">{children}</div>
    </section>
  )
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="w-28 shrink-0 text-muted-foreground">{label}</span>
      <div className="min-w-0 break-words">{children}</div>
    </div>
  )
}

export function LeadDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient()
  const canCall = useAuthStore((s) => s.hasPermission("customers.manage"))
  const query = useQuery({ queryKey: ["widget-lead", id], queryFn: () => apiGetWidgetLead(id) })
  const call = useMutation({
    mutationFn: () => apiCallWidgetLead(id),
    onSuccess: () => {
      toast.success("The AI agent is calling now")
      qc.invalidateQueries({ queryKey: ["widget-lead", id] })
      qc.invalidateQueries({ queryKey: ["widget-leads"] })
      qc.invalidateQueries({ queryKey: ["widget-lead-summary"] })
    },
    onError: (e) => toast.error("Couldn't start the call", { description: getApiErrorMessage(e, "Try again") }),
  })
  const lead = query.data
  const utm = Object.entries(lead?.utm ?? {})

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{lead?.name ?? "Chat lead"}</DialogTitle>
          <DialogDescription>{lead ? `Came in ${formatDate(lead.created_at)} through website chat` : "Loading"}</DialogDescription>
        </DialogHeader>

        {query.isLoading && <Skeleton className="h-48 w-full" />}
        {query.isError && (
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(query.error, "Couldn't load this lead")}
          </p>
        )}
        {lead && (
          <div className="space-y-5">
            <Section title="Contact">
              <Line label="Phone">{lead.phone ?? "-"}</Line>
              <Line label="Email">{lead.email ?? "-"}</Line>
              <Line label="Wants">{lead.interest ?? "-"}</Line>
            </Section>

            {lead.answers.length > 0 && (
              <Section title="Their answers">
                {lead.answers.map((a) => (
                  <Line key={a.key} label={a.label}>
                    {a.value === true ? "Yes" : a.value === false ? "No" : String(a.value)}
                  </Line>
                ))}
              </Section>
            )}

            <Section title="Call">
              <Line label="Status">
                <Badge variant={CALL_STATUS_VARIANT[lead.call_status]}>{CALL_STATUS_LABEL[lead.call_status]}</Badge>
              </Line>
              <Line label="Attempts">{lead.call_attempts}</Line>
              {lead.call_note && <Line label="Their note">{lead.call_note}</Line>}
              {lead.last_call_error && <Line label="Last problem">{lead.last_call_error}</Line>}
              {canCall && (
                <div className="pt-1">
                  <Button size="sm" disabled={!lead.consent_call || !lead.phone || call.isPending} onClick={() => call.mutate()}>
                    {call.isPending ? <Spinner className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Phone className="mr-2 h-3.5 w-3.5" />}
                    {lead.call_attempts > 0 ? "Call again with the AI agent" : "Call with the AI agent"}
                  </Button>
                  {!lead.consent_call && <p className="mt-1.5 text-xs text-muted-foreground">They haven&apos;t agreed to a call, so it can&apos;t be placed.</p>}
                </div>
              )}
            </Section>

            <Section title="Permission to call">
              {lead.consent_call ? (
                <>
                  <Line label="Agreed">
                    <Badge variant="success">Yes</Badge>
                  </Line>
                  <Line label="They saw">&ldquo;{lead.consent_text}&rdquo;</Line>
                  <Line label="When">{lead.consent_at ? formatDate(lead.consent_at) : "-"}</Line>
                  <Line label="From IP">{lead.consent_ip ?? "-"}</Line>
                </>
              ) : (
                <Line label="Agreed">No</Line>
              )}
            </Section>

            <Section title="Where they came from">
              <Line label="Page">{lead.page_url ?? "-"}</Line>
              <Line label="Referrer">{lead.referrer || "Direct"}</Line>
              {utm.length > 0 && (
                <Line label="Campaign">
                  <span className="flex flex-wrap gap-1">
                    {utm.map(([k, v]) => (
                      <Badge key={k} variant="secondary">
                        {utmLabel(k)}: {v}
                      </Badge>
                    ))}
                  </span>
                </Line>
              )}
              <Line label="Device">{lead.user_agent ?? "-"}</Line>
            </Section>

            <div className="flex flex-wrap gap-3 pt-1 text-sm">
              {lead.crm_lead_id && (
                <Link href={`/crm/leads/${lead.crm_lead_id}`} className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
                  Open in CRM <ExternalLink className="h-3 w-3" aria-hidden />
                </Link>
              )}
              {lead.call_id && (
                <Link href={`/calls/${lead.call_id}`} className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
                  View the call <ExternalLink className="h-3 w-3" aria-hidden />
                </Link>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
