"use client"

import { useQuery } from "@tanstack/react-query"

import { apiGetPostCallSettings, apiListPostCallLog } from "@/lib/api/post-call"
import { useAuthStore } from "@/lib/stores/auth-store"
import { QueryState } from "@/components/insights/bits"
import { PostCallForm } from "@/components/post-call/post-call-form"
import { SendLog } from "@/components/post-call/send-log"

import { PageTitle } from "@/components/app/page-header"
export default function CallFollowUpsPage() {
  const canEdit = useAuthStore((s) => s.hasPermission("settings.manage"))
  const business = useAuthStore((s) => s.currentTenant?.name)
  const settings = useQuery({ queryKey: ["post-call-settings"], queryFn: apiGetPostCallSettings })
  const log = useQuery({ queryKey: ["post-call-log"], queryFn: () => apiListPostCallLog(30) })

  return (
    <div className="max-w-3xl space-y-6">
      <div className="min-w-0 flex-1"><PageTitle back={{ href: "/settings", label: "Settings" }} title="Call follow-ups" description={<>Automatically thank customers on WhatsApp and by email after a call, and send your team a summary.</>} /></div>

      <QueryState query={settings} emptyText="Couldn't load these settings." height="h-96">
        {(s) => <PostCallForm key={JSON.stringify(s)} initial={s} business={business} canEdit={canEdit} />}
      </QueryState>

      <QueryState query={log} emptyText="" height="h-24">
        {(items) => <SendLog items={items} />}
      </QueryState>
    </div>
  )
}
