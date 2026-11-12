"use client"

import Link from "next/link"
import { MailboxCard } from "@/components/campaigns/mailbox-card"
import { WidgetLibrary } from "@/components/channels/widget-library"
import { PageHeader } from "@/components/app/page-header"
import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/lib/stores/auth-store"

export default function EmailPage() {
  const canManage = useAuthStore((s) => s.hasPermission("campaigns.manage"))

  return (
    <div>
      <PageHeader
        title="Connected mailbox"
        description="Connect an address, then add the documents replies can use."
        askAi="Help me connect my business email and write a first campaign."
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link href="/inbox?channel=email">Inbox</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/campaigns?channel=email">Campaigns</Link>
            </Button>
          </div>
        }
      />
      <MailboxCard canManage={canManage} />
      <details className="rounded-lg border border-border bg-card p-4">
        <summary className="cursor-pointer text-sm font-semibold text-stone-900">Documents replies can use</summary>
        <p className="mt-2 max-w-xl text-[13px] text-stone-600">
          Turn on Email under Channels and choose an agent. Replies quote these documents.
        </p>
        <div className="mt-4">
          <WidgetLibrary
            heading="Your documents"
            note="Paste text, upload a file, or give a website. Replies use the same documents as the website chat."
          />
        </div>
      </details>
    </div>
  )
}
