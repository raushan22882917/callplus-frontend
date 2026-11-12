"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Laptop, Smartphone } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiListSessions, apiRevokeOtherSessions, apiRevokeSession } from "@/lib/api/security"
import { formatDate } from "@/lib/utils"

function isPhone(device: string) {
  return /iPhone|iPad|Android/.test(device)
}

export function SessionsCard() {
  const qc = useQueryClient()
  const sessions = useQuery({ queryKey: ["sessions"], queryFn: apiListSessions })
  const refresh = () => qc.invalidateQueries({ queryKey: ["sessions"] })

  const revoke = useMutation({
    mutationFn: apiRevokeSession,
    onSuccess: () => {
      toast.success("Signed that device out")
      refresh()
    },
    onError: (e) => toast.error("Couldn't sign it out", { description: getApiErrorMessage(e, "Try again") }),
  })
  const revokeOthers = useMutation({
    mutationFn: apiRevokeOtherSessions,
    onSuccess: ({ revoked }) => {
      toast.success(revoked === 0 ? "No other devices were signed in" : `Signed out ${revoked} other device${revoked === 1 ? "" : "s"}`)
      refresh()
    },
    onError: (e) => toast.error("Couldn't sign out", { description: getApiErrorMessage(e, "Try again") }),
  })

  const others = (sessions.data ?? []).filter((s) => !s.current)

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-base">Where you&apos;re signed in</CardTitle>
          <CardDescription>Sign out any device you don&apos;t recognise. You&apos;ll also get an email when someone signs in from somewhere new.</CardDescription>
        </div>
        {others.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={revokeOthers.isPending}
            onClick={() => confirm("Sign out of every other device?") && revokeOthers.mutate()}
          >
            {revokeOthers.isPending && <Spinner className="mr-2 h-3.5 w-3.5 animate-spin" />}
            Sign out everywhere else
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {sessions.isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : sessions.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(sessions.error, "Couldn't load your sessions")}
          </p>
        ) : (sessions.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No other sessions are being tracked yet. This browser will appear after its next refresh.</p>
        ) : (
          <ul className="divide-y">
            {sessions.data!.map((s) => {
              const Icon = isPhone(s.device) ? Smartphone : Laptop
              return (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        {s.device}
                        {s.current && <Badge variant="success">This device</Badge>}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {s.ip_address ?? "Unknown location"} · active {formatDate(s.last_seen_at)} · signed in {formatDate(s.created_at)}
                      </p>
                    </div>
                  </div>
                  {!s.current && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0 hover:text-destructive"
                      disabled={revoke.isPending}
                      onClick={() => revoke.mutate(s.id)}
                      aria-label={`Sign out ${s.device}`}
                    >
                      Sign out
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
