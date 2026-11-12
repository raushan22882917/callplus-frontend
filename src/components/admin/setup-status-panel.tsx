"use client"

import { useQuery } from "@tanstack/react-query"
import { CheckCircle2, CircleAlert, ListChecks } from "lucide-react"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiAdminSetupStatus } from "@/lib/api/platform"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

/** Which platform-level services are configured. The values themselves are never shown. */
export function SetupStatusPanel() {
  const q = useQuery({ queryKey: ["admin-setup-status"], queryFn: apiAdminSetupStatus })
  const data = q.data
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ListChecks className="h-4 w-4" /> Platform setup
        </CardTitle>
        <CardDescription>
          {data ? `${data.ready} of ${data.total} services are ready` : "Email, calls, speech and payments for every workspace"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {q.isLoading && <Skeleton className="h-24 w-full" />}
        {q.isError && (
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(q.error)}
          </p>
        )}
        {data && (
          <ul className="grid gap-2 md:grid-cols-2">
            {data.items.map((item) => (
              <li key={item.key} className="rounded-lg border p-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  {item.ready ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Ready" />
                  ) : (
                    <CircleAlert className="h-4 w-4 shrink-0 text-amber-500" aria-label="Not set up" />
                  )}
                  {item.label}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{item.enables}</p>
                {!item.ready && (
                  <p className="mt-1.5 break-words font-mono text-[11px] text-amber-500/90">Needs {item.needs.join(" · ")}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
