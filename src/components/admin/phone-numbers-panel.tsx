"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"
import { AlertTriangle, CheckCircle2, CircleAlert, Copy, Phone } from "lucide-react"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiAdminAssignNumber,
  apiAdminAssignNumberRequest,
  apiAdminDeclineNumberRequest,
  apiAdminExotel,
  apiAdminListNumberRequests,
  apiAdminListTenants,
  apiAdminUnassignNumber,
  type AdminExotelSetup,
  type AdminNumberRequest,
  type AdminNumberRequestFilter,
  type AdminPlatformNumber,
} from "@/lib/api/platform"
import { formatDate } from "@/lib/utils"
import { NumberRequestBadge } from "@/components/phone-numbers/number-requests"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"

const selectClass =
  "h-9 w-full rounded-md border border-input bg-card px-3 text-sm tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Invalidates everything a number change can touch, here and in the tenants list. */
function useRefresh() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ["admin-exotel"] })
    qc.invalidateQueries({ queryKey: ["admin-number-requests"] })
    qc.invalidateQueries({ queryKey: ["admin-tenants"] })
    qc.invalidateQueries({ queryKey: ["admin-tenant"] })
  }
}

/**
 * The platform's own Exotel numbers: whether the account is set up, businesses asking for a number, and who
 * has each number. Businesses can also connect their own Exotel account; those numbers are not listed here.
 */
export function PhoneNumbersPanel() {
  const exotel = useQuery({ queryKey: ["admin-exotel"], queryFn: apiAdminExotel })
  const numbers = exotel.data?.numbers ?? []
  const free = numbers.filter((n) => !n.assigned)

  return (
    <section aria-labelledby="admin-phone-numbers" className="space-y-4">
      <div>
        <h2 id="admin-phone-numbers" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Phone className="h-5 w-5" aria-hidden /> Phone numbers
        </h2>
        <p className="text-sm text-muted-foreground">
          Numbers on CallPlus&apos;s own Exotel account, and businesses that asked for one.
        </p>
      </div>
      <ExotelSetupCard query={exotel} />
      <NumberRequestsCard free={free} loadingNumbers={exotel.isLoading} />
      <PlatformNumbersCard numbers={numbers} loading={exotel.isLoading} />
    </section>
  )
}

function ExotelSetupCard({ query }: { query: UseQueryResult<AdminExotelSetup> }) {
  const d = query.data
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success("Stream address copied")
    } catch {
      toast.error("Could not copy. Select the address and copy it yourself.")
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {d?.configured ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden />
          ) : (
            <CircleAlert className="h-4 w-4 text-amber-500" aria-hidden />
          )}
          CallPlus Exotel account
        </CardTitle>
        <CardDescription>
          {query.isLoading ? "Checking the setup..." : d?.configured ? "Set up. Numbers below can be given to businesses." : "Not set up yet."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {query.isLoading && <Skeleton className="h-20 w-full" />}
        {query.isError && (
          <p role="alert" className="text-destructive">
            {getApiErrorMessage(query.error)}
          </p>
        )}
        {d?.error && (
          <p role="alert" className="flex items-start gap-2 rounded-md border border-amber-300/60 bg-amber-50 px-3 py-2 text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>Could not reach Exotel: {d.error}</span>
          </p>
        )}
        {d && !d.configured && (
          <div className="space-y-2">
            <p>Set these on the API server, then restart it:</p>
            <ul className="flex flex-wrap gap-1.5">
              {d.missing.map((m) => (
                <li key={m}>
                  <code className="rounded bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-xs">{m}</code>
                </li>
              ))}
            </ul>
          </div>
        )}
        {d?.configured && d.stream_url && (
          <div className="space-y-1.5">
            <Label htmlFor="admin-stream-url">Stream address for the Exotel Voicebot applet</Label>
            <div className="flex gap-2">
              <Input id="admin-stream-url" readOnly value={d.stream_url} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
              <Button type="button" size="icon" variant="outline" onClick={() => copy(d.stream_url!)} aria-label="Copy stream address">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
        {d && d.setup_steps.length > 0 && (
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            {d.setup_steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

function NumberRequestsCard({ free, loadingNumbers }: { free: AdminPlatformNumber[]; loadingNumbers: boolean }) {
  const [filter, setFilter] = useState<AdminNumberRequestFilter>("pending")
  const [assigning, setAssigning] = useState<AdminNumberRequest | null>(null)
  const [declining, setDeclining] = useState<AdminNumberRequest | null>(null)
  const q = useQuery({ queryKey: ["admin-number-requests", filter], queryFn: () => apiAdminListNumberRequests(filter) })

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Number requests</CardTitle>
            <CardDescription>Businesses asking CallPlus for a number.</CardDescription>
          </div>
          <div role="group" aria-label="Show requests" className="inline-flex rounded-full border border-border bg-foreground/[0.04] p-0.5">
            {(["pending", "all"] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${filter === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                {f === "pending" ? "Pending" : "All"}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {q.isLoading && <Skeleton className="h-24 w-full" />}
        {q.isError && <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>}
        {q.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">{filter === "pending" ? "No requests are waiting." : "No requests yet."}</p>
        )}
        {q.data && q.data.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Business</th>
                <th className="py-2 pr-3 font-medium">Requested by</th>
                <th className="py-2 pr-3 font-medium">Note</th>
                <th className="py-2 pr-3 font-medium">Requested</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {q.data.map((r) => (
                <tr key={r.id} className="border-b align-top last:border-0">
                  <td className="py-2 pr-3">
                    <div className="font-medium">{r.tenant_name}</div>
                    <div className="text-xs capitalize text-muted-foreground">{r.plan_tier ?? "legacy"} plan</div>
                  </td>
                  <td className="py-2 pr-3 text-muted-foreground">{r.requested_by_email ?? "—"}</td>
                  <td className="max-w-[240px] py-2 pr-3">{r.note || <span className="text-muted-foreground">—</span>}</td>
                  <td className="whitespace-nowrap py-2 pr-3 tabular-nums text-muted-foreground">{formatDate(r.created_at)}</td>
                  <td className="py-2 pr-3">
                    <NumberRequestBadge status={r.status} />
                    {r.phone_number && <div className="mt-1 text-xs tabular-nums">{r.phone_number}</div>}
                    {r.status === "declined" && r.admin_note && <div className="mt-1 text-xs text-muted-foreground">{r.admin_note}</div>}
                  </td>
                  <td className="py-2 text-right">
                    {r.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setDeclining(r)} aria-label={`Decline request from ${r.tenant_name}`}>
                          Decline
                        </Button>
                        <Button size="sm" onClick={() => setAssigning(r)} aria-label={`Assign a number to ${r.tenant_name}`}>
                          Assign
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>

      <AssignDialog
        open={!!assigning}
        onClose={() => setAssigning(null)}
        title={assigning ? `Assign a number to ${assigning.tenant_name}` : ""}
        description={assigning?.note ? `Their note: ${assigning.note}` : "Pick one of CallPlus's free numbers."}
        free={free}
        loadingNumbers={loadingNumbers}
        submit={(data) => apiAdminAssignNumberRequest(assigning!.id, data)}
        successMessage={(e164) => `${e164} assigned to ${assigning?.tenant_name}`}
      />
      <DeclineDialog request={declining} onClose={() => setDeclining(null)} />
    </Card>
  )
}

/** Shared by "Assign" on a request and "Assign to business" on a free number. */
function AssignDialog(props: {
  open: boolean
  onClose: () => void
  title: string
  description: string
  free: AdminPlatformNumber[]
  loadingNumbers: boolean
  /** Fixes the number (assigning a free number) instead of picking one. */
  fixedE164?: string
  /** Shows a business picker (assigning a free number directly). */
  pickTenant?: boolean
  submit: (data: { e164: string; ai_agent_id: string | null }, tenantId: string | null) => Promise<unknown>
  successMessage: (e164: string) => string
}) {
  return (
    <Dialog open={props.open} onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="sm:max-w-md">{props.open && <AssignForm {...props} />}</DialogContent>
    </Dialog>
  )
}

function AssignForm({
  onClose,
  title,
  description,
  free,
  loadingNumbers,
  fixedE164,
  pickTenant,
  submit,
  successMessage,
}: React.ComponentProps<typeof AssignDialog>) {
  const refresh = useRefresh()
  const [e164, setE164] = useState(fixedE164 ?? "")
  const [tenantId, setTenantId] = useState("")
  const [agentId, setAgentId] = useState("")
  const tenants = useQuery({
    queryKey: ["admin-tenants", ""],
    queryFn: () => apiAdminListTenants({}),
    enabled: !!pickTenant,
  })
  const agentOk = agentId.trim() === "" || UUID.test(agentId.trim())
  const ready = !!e164 && agentOk && (!pickTenant || !!tenantId)

  const save = useMutation({
    mutationFn: () => submit({ e164, ai_agent_id: agentId.trim() || null }, pickTenant ? tenantId : null),
    onSuccess: () => {
      toast.success(successMessage(e164))
      refresh()
      onClose()
    },
    onError: (e) => toast.error("Could not assign the number", { description: getApiErrorMessage(e) }),
  })

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) save.mutate()
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      {pickTenant && (
        <div className="space-y-1.5">
          <Label htmlFor="assign-tenant">Business</Label>
          {tenants.isLoading ? (
            <Skeleton className="h-9 w-full" />
          ) : (
            <select id="assign-tenant" value={tenantId} onChange={(e) => setTenantId(e.target.value)} className={selectClass} required>
              <option value="">Choose a business</option>
              {(tenants.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.slug})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {fixedE164 ? (
        <p className="text-sm">
          Number: <span className="font-medium tabular-nums">{fixedE164}</span>
        </p>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="assign-number">Number</Label>
          {loadingNumbers ? (
            <Skeleton className="h-9 w-full" />
          ) : free.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No free numbers. Buy an ExoPhone in CallPlus&apos;s Exotel account, or unassign one first.
            </p>
          ) : (
            <select id="assign-number" value={e164} onChange={(e) => setE164(e.target.value)} className={selectClass} required>
              <option value="">Choose a free number</option>
              {free.map((n) => (
                <option key={n.e164} value={n.e164}>
                  {n.e164}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="assign-agent">AI agent ID (optional)</Label>
        <Input
          id="assign-agent"
          value={agentId}
          onChange={(e) => setAgentId(e.target.value)}
          placeholder="Leave empty and the business picks one"
          className="font-mono text-xs"
          aria-invalid={!agentOk}
          aria-describedby="assign-agent-hint"
        />
        <p id="assign-agent-hint" className={`text-[11px] ${agentOk ? "text-muted-foreground" : "text-destructive"}`}>
          {agentOk ? "The ID of one of the business's AI agents. Without one, calls go to the business's team until it picks an agent." : "This is not a valid agent ID."}
        </p>
      </div>

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose} disabled={save.isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={!ready || save.isPending}>
          {save.isPending ? "Assigning..." : "Assign number"}
        </Button>
      </DialogFooter>
    </form>
  )
}

function DeclineDialog({ request, onClose }: { request: AdminNumberRequest | null; onClose: () => void }) {
  const refresh = useRefresh()
  const [note, setNote] = useState("")
  const decline = useMutation({
    mutationFn: () => apiAdminDeclineNumberRequest(request!.id, note.trim() || null),
    onSuccess: () => {
      toast.success(`Request from ${request?.tenant_name} declined`)
      refresh()
      setNote("")
      onClose()
    },
    onError: (e) => toast.error("Could not decline the request", { description: getApiErrorMessage(e) }),
  })
  return (
    <Dialog open={!!request} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            decline.mutate()
          }}
        >
          <DialogHeader>
            <DialogTitle>Decline request from {request?.tenant_name}?</DialogTitle>
            <DialogDescription>The business sees your note on its Phone numbers page.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="decline-note">Note for the business (optional)</Label>
            <Textarea id="decline-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={decline.isPending}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={decline.isPending}>
              {decline.isPending ? "Declining..." : "Decline"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function PlatformNumbersCard({ numbers, loading }: { numbers: AdminPlatformNumber[]; loading: boolean }) {
  const refresh = useRefresh()
  const [assignFor, setAssignFor] = useState<AdminPlatformNumber | null>(null)
  const [unassigning, setUnassigning] = useState<AdminPlatformNumber | null>(null)
  const unassign = useMutation({
    mutationFn: (n: AdminPlatformNumber) => apiAdminUnassignNumber(n.phone_number_id!),
    onSuccess: (_, n) => {
      toast.success(`${n.e164} is free again`)
      refresh()
      setUnassigning(null)
    },
    onError: (e) => toast.error("Could not unassign the number", { description: getApiErrorMessage(e) }),
  })
  const freeCount = numbers.filter((n) => !n.assigned).length

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">CallPlus numbers</CardTitle>
        <CardDescription>
          {loading ? "Loading..." : (
            <>
              <span className="tabular-nums">{numbers.length}</span> numbers, <span className="tabular-nums">{freeCount}</span> free
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {loading && <Skeleton className="h-24 w-full" />}
        {!loading && numbers.length === 0 && (
          <p className="text-sm text-muted-foreground">No numbers found on CallPlus&apos;s Exotel account.</p>
        )}
        {numbers.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Number</th>
                <th className="py-2 pr-3 font-medium">Business</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {numbers.map((n) => (
                <tr key={n.e164} className="border-b last:border-0">
                  <td className="py-2 pr-3 font-medium tabular-nums">{n.e164}</td>
                  <td className="py-2 pr-3">
                    {n.assigned ? n.tenant_name ?? "A business" : <Badge variant="success">Free</Badge>}
                  </td>
                  <td className="py-2 text-right">
                    {n.assigned ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!n.phone_number_id}
                        onClick={() => setUnassigning(n)}
                        aria-label={`Unassign ${n.e164}`}
                      >
                        Unassign
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setAssignFor(n)} aria-label={`Assign ${n.e164} to a business`}>
                        Assign to business
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>

      <AssignDialog
        open={!!assignFor}
        onClose={() => setAssignFor(null)}
        title="Assign to a business"
        description="The number shows on the business's Phone numbers page as provided by CallPlus."
        free={[]}
        loadingNumbers={false}
        fixedE164={assignFor?.e164}
        pickTenant
        submit={(data, tenantId) => apiAdminAssignNumber(tenantId!, data)}
        successMessage={(e164) => `${e164} assigned`}
      />

      <Dialog open={!!unassigning} onOpenChange={(o) => !o && setUnassigning(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Unassign <span className="tabular-nums">{unassigning?.e164}</span>?
            </DialogTitle>
            <DialogDescription>
              {unassigning?.tenant_name ?? "The business"} stops receiving calls on this number straight away, and it becomes free to assign again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setUnassigning(null)} disabled={unassign.isPending}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => unassigning && unassign.mutate(unassigning)} disabled={unassign.isPending}>
              {unassign.isPending ? "Unassigning..." : "Unassign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
