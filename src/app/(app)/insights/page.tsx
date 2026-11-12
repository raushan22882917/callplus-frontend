"use client"

import Link from "next/link"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import dynamic from "next/dynamic"

import { PageTitle } from "@/components/app/page-header"
const Loading = () => <div className="h-64 animate-pulse rounded-lg bg-muted" />
const AITab = dynamic(() => import("@/components/insights/ops-tab").then((m) => m.AITab), { loading: Loading })
const AgentsCampaignsTab = dynamic(() => import("@/components/insights/ops-tab").then((m) => m.AgentsCampaignsTab), { loading: Loading })
const CXTab = dynamic(() => import("@/components/insights/cx-tab").then((m) => m.CXTab), { loading: Loading })
const ForecastTab = dynamic(() => import("@/components/insights/forecast-tab").then((m) => m.ForecastTab), { loading: Loading })
const CsatTab = dynamic(() => import("@/components/insights/csat-tab").then((m) => m.CsatTab), { loading: Loading })
const QATab = dynamic(() => import("@/components/insights/qa-tab").then((m) => m.QATab), { loading: Loading })

export default function InsightsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <PageTitle title="Insights" description={<>Call quality, customer experience, AI performance and capacity planning.</>} />
        </div>
        <Button asChild variant="outline">
          <Link href="/insights/search"><Search className="mr-1.5 h-4 w-4" /> Search transcripts</Link>
        </Button>
      </div>
      <Tabs defaultValue="qa">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="qa">QA scores</TabsTrigger>
          <TabsTrigger value="cx">Customer experience</TabsTrigger>
          <TabsTrigger value="csat">CSAT surveys</TabsTrigger>
          <TabsTrigger value="ai">AI analytics</TabsTrigger>
          <TabsTrigger value="agents">Agents and campaigns</TabsTrigger>
          <TabsTrigger value="forecast">Forecast</TabsTrigger>
        </TabsList>
        <TabsContent value="qa" className="mt-4"><QATab /></TabsContent>
        <TabsContent value="cx" className="mt-4"><CXTab /></TabsContent>
        <TabsContent value="csat" className="mt-4"><CsatTab /></TabsContent>
        <TabsContent value="ai" className="mt-4"><AITab /></TabsContent>
        <TabsContent value="agents" className="mt-4"><AgentsCampaignsTab /></TabsContent>
        <TabsContent value="forecast" className="mt-4"><ForecastTab /></TabsContent>
      </Tabs>
    </div>
  )
}
