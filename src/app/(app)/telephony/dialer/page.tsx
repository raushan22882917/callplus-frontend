"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { apiListCampaigns } from "@/lib/api/telephony_plus"
import { useAuthStore } from "@/lib/stores/auth-store"
import { CampaignStatsPanel, PreviewDialer } from "@/components/telephony_plus/campaign-results"
import { DialerSettingsForm } from "@/components/telephony_plus/dialer-settings-form"
import { DndRegistry } from "@/components/telephony_plus/dnd-registry"
import { ListState, NativeSelect, PageHeader, Panel } from "@/components/telephony_plus/common"

export default function DialerPage() {
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("campaigns.manage")
  const campaigns = useQuery({
    queryKey: ["tp-campaigns", currentTenant?.id],
    queryFn: apiListCampaigns,
    enabled: !!currentTenant?.id,
  })
  const [selected, setSelected] = useState("")

  const voice = (campaigns.data ?? []).filter((c) => c.channel === "voice")
  const campaignId = selected || voice[0]?.id || ""
  const current = voice.find((c) => c.id === campaignId)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dialer"
        description="Call a list automatically, with retries, calling hours and a do-not-call list."
        actions={
          voice.length > 0 && (
            <div className="flex items-center gap-2">
              <NativeSelect className="w-56" value={campaignId} onChange={(e) => setSelected(e.target.value)} aria-label="Campaign">
                {voice.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
              {current && <Badge variant="secondary" className="capitalize">{current.status}</Badge>}
            </div>
          )
        }
      />

      <Tabs defaultValue="settings">
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="settings">Dialer settings</TabsTrigger>
            <TabsTrigger value="results">Stats &amp; export</TabsTrigger>
            <TabsTrigger value="preview">Preview dialer</TabsTrigger>
            <TabsTrigger value="dnd">DND registry</TabsTrigger>
          </TabsList>
        </div>

        {(["settings", "results", "preview"] as const).map((tab) => (
          <TabsContent key={tab} value={tab}>
            {campaigns.isLoading || campaigns.error || !campaignId ? (
              <Panel>
                <ListState
                  isLoading={campaigns.isLoading}
                  error={campaigns.error}
                  isEmpty
                  emptyTitle="No voice campaigns yet"
                  emptyHint="Create a voice campaign under Campaigns, then configure how it dials here."
                >
                  <span />
                </ListState>
              </Panel>
            ) : tab === "settings" ? (
              <DialerSettingsForm key={campaignId} campaignId={campaignId} canManage={canManage} />
            ) : tab === "results" ? (
              <CampaignStatsPanel key={campaignId} campaignId={campaignId} />
            ) : (
              <PreviewDialer key={campaignId} campaignId={campaignId} canManage={canManage} />
            )}
          </TabsContent>
        ))}

        <TabsContent value="dnd">
          <DndRegistry />
        </TabsContent>
      </Tabs>
    </div>
  )
}
