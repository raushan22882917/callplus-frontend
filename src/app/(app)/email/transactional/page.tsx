"use client"

import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { QueryState } from "@/components/insights/bits"
import { PostCallForm } from "@/components/post-call/post-call-form"
import { SendLog } from "@/components/post-call/send-log"
import { apiGetPostCallSettings, apiListPostCallLog } from "@/lib/api/post-call"
import { useAuthStore } from "@/lib/stores/auth-store"

export default function EmailTransactionalPage() {
  const canEdit = useAuthStore((s) => s.hasPermission("settings.manage"))
  const business = useAuthStore((s) => s.currentTenant?.name)
  const settings = useQuery({ queryKey: ["post-call-settings"], queryFn: apiGetPostCallSettings })
  const log = useQuery({ queryKey: ["post-call-log"], queryFn: () => apiListPostCallLog(100) })
  const emailLog = (log.data ?? []).filter((item) => item.channel === "email")

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Transactional" description="The email sent after a call, and the messages that have already gone out." />
      <div className="space-y-6">
        <QueryState query={settings} emptyText="Couldn't load these settings." height="h-96">
          {(row) => <PostCallForm key={JSON.stringify(row)} initial={row} business={business} canEdit={canEdit} />}
        </QueryState>
        <SendLog items={emailLog} />
      </div>
    </div>
  )
}
