"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiExportAuditLogs, apiListAuditLogs } from "@/lib/api/security";
import { getApiErrorMessage } from "@/lib/api/client";
import { toast } from "sonner";
import { useAuthStore } from "@/lib/stores/auth-store";
import { AuditLog } from "@/lib/types/api";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Shield, RefreshCw, Search, FileCode, Eye, Users, CheckCircle2, Activity } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";
import { PageTitle } from "@/components/app/page-header"

export default function AuditLogPage() {
  const { currentTenant } = useAuthStore();
  const { openAssistantDrawer } = useAssistantDrawerStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const [category, setCategory] = useState("");
  const [period, setPeriod] = useState<"all" | "24h" | "7d" | "30d">("all");
  const [since, setSince] = useState<string | undefined>(undefined);
  const [exporting, setExporting] = useState(false);
  const filters = { action: category || undefined, since };

  // The cutoff is fixed when a period is chosen, so the query key stays stable between renders.
  const choosePeriod = (value: typeof period) => {
    setPeriod(value);
    const hours = { all: 0, "24h": 24, "7d": 24 * 7, "30d": 24 * 30 }[value];
    setSince(hours ? new Date(Date.now() - hours * 3_600_000).toISOString() : undefined);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const blob = await apiExportAuditLogs(filters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "audit-log.csv";
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Audit log exported");
    } catch (e) {
      toast.error("Couldn't export", { description: getApiErrorMessage(e, "Try again") });
    } finally {
      setExporting(false);
    }
  };

  const logsQuery = useQuery({
    queryKey: ["audit-logs", currentTenant?.id, filters.action, filters.since],
    queryFn: () => apiListAuditLogs(filters, 100),
    enabled: !!currentTenant?.id,
  });

  const logs = logsQuery.data || [];

  const filteredLogs = logs.filter((l) => {
    const q = searchTerm.toLowerCase();
    return (
      l.action.toLowerCase().includes(q) ||
      l.resource_type.toLowerCase().includes(q) ||
      l.resource_id.toLowerCase().includes(q) ||
      l.actor_user_id.toLowerCase().includes(q)
    );
  });

  const uniqueActors = Array.from(new Set(logs.map((l) => l.actor_user_id))).length;
  const uniqueResources = Array.from(new Set(logs.map((l) => l.resource_type))).length;
  const uniqueActions = Array.from(new Set(logs.map((l) => l.action))).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Audit log" description={<>Who changed what, and when.</>} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              openAssistantDrawer(
                "Perform a compliance and security audit on our recent system audit events, RBAC permission changes, and identify any unusual access spikes."
              )
            }
          >Ask AI</Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => logsQuery.refetch()}
            className="border-stone-200 bg-card hover:bg-stone-100 text-stone-700 text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor="audit-category" className="text-[12px] font-medium text-stone-500">Event type</label>
          <select
            id="audit-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="">All events</option>
            <option value="api_key">API keys</option>
            <option value="session">Sessions and sign-outs</option>
            <option value="cost_controls">Costs and limits</option>
            <option value="oauth">Social sign-in</option>
            <option value="mcp">MCP tool use</option>
            <option value="audit">Audit exports</option>
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="audit-period" className="text-[12px] font-medium text-stone-500">Period</label>
          <select
            id="audit-period"
            value={period}
            onChange={(e) => choosePeriod(e.target.value as typeof period)}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="all">All time</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </div>
        <Button variant="outline" size="sm" className="ml-auto text-xs" onClick={exportCsv} disabled={exporting}>
          {exporting ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <FileCode className="mr-1.5 h-3.5 w-3.5" />}
          Export CSV
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="bg-card border border-border p-4">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[12px] font-medium">Total Events</span>
            <Shield className="h-4 w-4 text-stone-400" />
          </div>
          <p className="text-[22px] font-semibold tracking-[-0.02em] text-foreground font-mono">
            {logs.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Recorded audit events</p>
        </Card>

        <Card className="bg-card border border-border p-4">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[12px] font-medium">Active Actors</span>
            <Users className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-[22px] font-semibold tracking-[-0.02em] text-foreground font-mono">
            {uniqueActors}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Staff & system actors</p>
        </Card>

        <Card className="bg-card border border-border p-4">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[12px] font-medium">Resource Types</span>
            <Activity className="h-4 w-4 text-stone-500" />
          </div>
          <p className="text-[22px] font-semibold tracking-[-0.02em] text-stone-700 font-mono">
            {uniqueResources}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Monitored entities</p>
        </Card>

        <Card className="bg-card border border-border p-4">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[12px] font-medium">Distinct Actions</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-[22px] font-semibold tracking-[-0.02em] text-emerald-600 font-mono">
            {uniqueActions}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Action event categories</p>
        </Card>
      </div>

      {/* Search Bar */}
      <Card className="bg-card border border-border p-3.5">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
          <Input
            placeholder="Filter by action (e.g. user.invited), resource type, or actor UUID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-9 pl-9 text-xs border-stone-200 focus:border-stone-400"
          />
        </div>
      </Card>

      {/* Audit Logs Table */}
      <Card className="bg-card border border-border overflow-hidden">
        {logsQuery.isLoading ? (
          <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
            <Spinner className="h-5 w-5 animate-spin text-emerald-600" />
            <span className="text-xs font-mono">Loading compliance trail...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
            <Shield className="h-10 w-10 stroke-1 text-stone-400 mb-3" />
            <p className="text-sm font-medium text-stone-800">No audit events found</p>
            <p className="text-xs text-stone-500 max-w-sm mt-1">
              Actions such as logins, agent updates, and role modifications will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-stone-200 bg-stone-50/70 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">TIMESTAMP</th>
                  <th className="px-4 py-3 font-medium">ACTION EVENT</th>
                  <th className="px-4 py-3 font-medium">ACTOR</th>
                  <th className="px-4 py-3 font-medium">TARGET RESOURCE</th>
                  <th className="px-4 py-3 font-medium text-right">DETAILS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="px-4 py-3 text-stone-500 text-[11px]">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-semibold text-stone-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      User #{log.actor_user_id ? log.actor_user_id.slice(0, 8) : "System"}
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      <span className="text-stone-400">{log.resource_type}:</span>{" "}
                      {log.resource_id ? log.resource_id.slice(0, 8) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedLog(log)}
                        className="h-7 px-2 text-xs text-stone-700 hover:text-stone-900 font-sans"
                      >
                        <Eye className="mr-1 h-3 w-3" />
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* JSON Inspector Dialog */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCode className="h-4 w-4 text-stone-700" />
              Audit Log Details
            </DialogTitle>
            <DialogDescription className="text-xs font-mono">
              Action: {selectedLog?.action} • Event ID: #{selectedLog?.id.slice(0, 8)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 font-mono text-xs">
            <div className="grid grid-cols-2 gap-2 text-[11px] bg-stone-50 p-2.5 rounded-md border border-stone-200">
              <div>
                <span className="text-stone-500">Actor UUID:</span>
                <p className="text-stone-800">{selectedLog?.actor_user_id || "System"}</p>
              </div>
              <div>
                <span className="text-stone-500">Timestamp:</span>
                <p className="text-stone-800">{selectedLog ? formatDate(selectedLog.created_at) : ""}</p>
              </div>
              <div>
                <span className="text-stone-500">Resource Type:</span>
                <p className="text-stone-800">{selectedLog?.resource_type}</p>
              </div>
              <div>
                <span className="text-stone-500">Resource ID:</span>
                <p className="text-stone-800">{selectedLog?.resource_id || "—"}</p>
              </div>
            </div>

            <div>
              <span className="text-stone-600 text-[11px] font-semibold">
                Event Payload (Extra Metadata)
              </span>
              <pre className="mt-1.5 rounded-md bg-stone-50 p-3 text-[11px] text-stone-800 overflow-x-auto border border-stone-200 max-h-60 leading-relaxed">
                {JSON.stringify(selectedLog?.extra || {}, null, 2)}
              </pre>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSelectedLog(null)}
              className="text-xs"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
