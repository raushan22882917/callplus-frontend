"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { RefreshCw } from "lucide-react"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiAdminSyncWebhooks, type WebhookSyncReport } from "@/lib/api/platform"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"

/** Points every client's Twilio numbers at this platform's current address. Preview first, then apply. */
export function WebhookSyncPanel() {
  const [report, setReport] = useState<WebhookSyncReport | null>(null)

  const run = useMutation({
    mutationFn: (apply: boolean) => apiAdminSyncWebhooks(apply),
    onSuccess: (r) => {
      setReport(r)
      if (r.applied) toast.success(`Updated ${r.counts.updated ?? 0} number${(r.counts.updated ?? 0) === 1 ? "" : "s"}`)
    },
    onError: (e) => toast.error(getApiErrorMessage(e, "Could not check the numbers")),
  })

  const pending = report && !report.applied ? (report.counts["would update"] ?? 0) : 0
  const failed = report?.counts.failed ?? 0

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <RefreshCw className="h-4 w-4" /> Number webhooks
            </CardTitle>
            <CardDescription>
              Run this after the platform moves to a new address. Checking changes nothing; webhooks that are not ours are left alone.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => run.mutate(false)}>
              {run.isPending && !run.variables && <Spinner className="mr-2 h-3.5 w-3.5 animate-spin" />}
              Check numbers
            </Button>
            {pending > 0 && (
              <Button size="sm" disabled={run.isPending} onClick={() => run.mutate(true)}>
                {run.isPending && run.variables && <Spinner className="mr-2 h-3.5 w-3.5 animate-spin" />}
                Update {pending} number{pending === 1 ? "" : "s"}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      {report && (
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            {report.applied ? "Updated to" : "Would point to"} <span className="font-mono text-foreground">{report.target}</span>
            {" · "}
            {Object.entries(report.counts)
              .map(([k, v]) => `${v} ${k}`)
              .join(", ") || "no Twilio numbers found"}
          </p>
          {failed > 0 && (
            <p role="alert" className="text-xs text-destructive">
              {failed} number{failed === 1 ? "" : "s"} could not be checked. See the errors below.
            </p>
          )}
          {report.numbers.some((n) => n.status !== "already correct") && (
            <div className="max-h-64 overflow-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="border-b text-left text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Workspace</th>
                    <th className="px-3 py-2 font-medium">Number</th>
                    <th className="px-3 py-2 font-medium">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {report.numbers
                    .filter((n) => n.status !== "already correct")
                    .map((n) => (
                      <tr key={`${n.tenant}-${n.number}`} className="border-b last:border-0">
                        <td className="px-3 py-2">{n.tenant}</td>
                        <td className="px-3 py-2 font-mono">{n.number}</td>
                        <td className="px-3 py-2">
                          {n.status}
                          {n.error && <span className="ml-1 text-destructive">· {n.error}</span>}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
