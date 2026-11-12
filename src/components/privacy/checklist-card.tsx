"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { CheckCircle2, Circle } from "lucide-react"
import { apiGetPrivacyChecklist } from "@/lib/api/privacy"
import { getApiErrorMessage } from "@/lib/api/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export function ChecklistCard() {
  const q = useQuery({ queryKey: ["privacy-checklist"], queryFn: apiGetPrivacyChecklist })
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Where you stand{q.data ? `: ${q.data.score} of ${q.data.total} done` : ""}
        </CardTitle>
        <CardDescription>
          What this software can check for you under India&apos;s DPDP Act. It cannot see your paperwork, vendor contracts
          or staff training; see the compliance guide for those.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {q.isLoading && <Skeleton className="h-32 w-full" />}
        {q.isError && <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>}
        {q.data && (
          <ul className="space-y-2">
            {q.data.items.map((item) => (
              <li key={item.key} className="flex items-start gap-2 text-sm">
                {item.ok ? (
                  <CheckCircle2 aria-label="Done" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle aria-label="To do" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                )}
                <span>
                  {item.label}
                  {!item.ok && (
                    <>
                      {" "}
                      <Link href={`/${item.href}`} className="text-emerald-700 hover:underline">
                        {item.hint || "Fix this"}
                      </Link>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
