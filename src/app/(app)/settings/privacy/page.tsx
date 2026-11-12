"use client"

import Link from "next/link"
import { FileWarning, Inbox } from "lucide-react"
import { useAuthStore } from "@/lib/stores/auth-store"
import { ChecklistCard } from "@/components/privacy/checklist-card"
import { ConsentCard } from "@/components/privacy/consent-card"
import { ProfileForm } from "@/components/privacy/profile-form"

import { PageTitle } from "@/components/app/page-header"
export default function PrivacySettingsPage() {
  const canManage = useAuthStore((s) => s.hasPermission("settings.manage"))
  return (
    <div className="max-w-3xl space-y-6">
      <div className="min-w-0 flex-1"><PageTitle back={{ href: "/settings", label: "Settings" }} title="Privacy (DPDP Act)" description={<>Your notice, consent record, privacy requests and breach register, for India&apos;s Digital Personal Data Protection Act. This is a working tool, not legal advice.</>} /></div>

      {canManage ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/settings/privacy/requests" className="flex items-center gap-3 rounded-lg border p-4 text-sm hover:bg-muted/50">
              <Inbox className="h-5 w-5" />
              <span>
                <span className="block font-medium">Privacy requests</span>
                <span className="text-xs text-muted-foreground">Access, correction, deletion and complaints, with deadlines</span>
              </span>
            </Link>
            <Link href="/settings/privacy/breaches" className="flex items-center gap-3 rounded-lg border p-4 text-sm hover:bg-muted/50">
              <FileWarning className="h-5 w-5" />
              <span>
                <span className="block font-medium">Breach register</span>
                <span className="text-xs text-muted-foreground">Log an incident and track the 72-hour report</span>
              </span>
            </Link>
          </div>
          <ChecklistCard />
          <ProfileForm canEdit />
          <ConsentCard canEdit />
        </>
      ) : (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">
          Privacy settings require the settings.manage permission. Ask an Owner or Admin.
        </p>
      )}
    </div>
  )
}
