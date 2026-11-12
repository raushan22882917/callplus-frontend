"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiConsentSummary, apiWithdrawConsent } from "@/lib/api/privacy"
import { getApiErrorMessage } from "@/lib/api/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const PURPOSE_LABELS: Record<string, string> = {
  enquiry: "Replying to enquiries",
  call_back: "Call-backs",
  marketing: "Marketing",
  recording: "Call recording",
}

export function ConsentCard({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ["privacy-consents"], queryFn: apiConsentSummary })
  const [contact, setContact] = useState("")
  const withdraw = useMutation({
    mutationFn: () => apiWithdrawConsent(contact.includes("@") ? { email: contact.trim() } : { phone: contact.trim() }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["privacy-consents"] })
      setContact("")
      toast.success(
        r.consents_withdrawn
          ? `Withdrawn ${r.consents_withdrawn} consent(s)${r.numbers_blocked ? "; the number will not be called again" : ""}`
          : "No active consent was found for that contact",
      )
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const rows = Object.entries(q.data ?? {})

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Consent record</CardTitle>
        <CardDescription>
          Every agreement given in your chat widget is kept with the notice wording, time and address it came from. If someone
          tells you by phone that they withdraw consent, record it here; their number is blocked from calls at once.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {q.data && rows.length === 0 && <p className="text-sm text-muted-foreground">No consents recorded yet.</p>}
        {rows.length > 0 && (
          <ul className="grid gap-2 sm:grid-cols-2">
            {rows.map(([purpose, n]) => (
              <li key={purpose} className="rounded-md border p-3 text-sm">
                <p className="font-medium">{PURPOSE_LABELS[purpose] ?? purpose}</p>
                <p className="text-xs text-muted-foreground">
                  {n.granted} active, {n.withdrawn} withdrawn
                </p>
              </li>
            ))}
          </ul>
        )}
        {canEdit && (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (contact.trim()) withdraw.mutate()
            }}
          >
            <div className="min-w-60 flex-1 space-y-1.5">
              <Label htmlFor="wd-contact">Record a withdrawal (phone or email)</Label>
              <Input id="wd-contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="+91 98765 43210" />
            </div>
            <Button type="submit" variant="outline" disabled={!contact.trim() || withdraw.isPending}>
              Withdraw consent
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
