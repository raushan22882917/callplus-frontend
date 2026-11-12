"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MoreVertical, Plus, RefreshCw, Search, Sparkles, Upload } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { CRM_STAGES, CrmLead, CrmStage, apiGetPipeline, apiRescoreAllLeads } from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CrmTabs, ScoreBadge, formatMoney } from "@/components/crm/common";
import { LeadFormDialog } from "@/components/crm/lead-form-dialog";
import { ImportLeadsDialog } from "@/components/crm/import-leads-dialog";
import { useMoveLead } from "@/components/crm/use-move-lead";
import { PageTitle } from "@/components/app/page-header"

const columnAccent: Record<CrmStage, string> = {
  new_lead: "bg-stone-400",
  contacted: "bg-blue-500",
  qualified: "bg-cyan-500",
  demo: "bg-primary",
  proposal: "bg-primary",
  negotiation: "bg-amber-500",
  won: "bg-emerald-500",
  lost: "bg-red-500",
};

function LeadCard({ lead, onMove }: { lead: CrmLead; onMove: (id: string, stage: CrmStage) => void }) {
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", lead.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className="group cursor-grab active:cursor-grabbing rounded-lg border border-stone-200 bg-card p-3 hover:border-stone-300"
    >
      <div className="flex items-start justify-between gap-2">
        <Link href={`/crm/leads/${lead.id}`} className="text-xs font-semibold text-stone-900 hover:underline break-words">
          {lead.name}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label={`Move ${lead.name}`}
              className="rounded p-0.5 text-stone-400 hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Move to stage</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {CRM_STAGES.filter((s) => s.value !== lead.stage).map((s) => (
              <DropdownMenuItem key={s.value} onSelect={() => onMove(lead.id, s.value)}>
                {s.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {(lead.email || lead.phone) && (
        <p className="mt-1 text-[11px] text-stone-500 truncate">{lead.phone || lead.email}</p>
      )}
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[11px] font-mono text-stone-600">
          {parseFloat(lead.value) > 0 ? formatMoney(lead.value, lead.currency) : "—"}
        </span>
        <ScoreBadge score={lead.score} />
      </div>
      {lead.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {lead.tags.slice(0, 3).map((t) => (
            <span key={t} className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600">
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CrmPipelinePage() {
  const qc = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const canManage = hasPermission("customers.manage");
  const [search, setSearch] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [dragOver, setDragOver] = useState<CrmStage | null>(null);
  const mover = useMoveLead();

  const pipeline = useQuery({
    queryKey: ["crm", "pipeline", currentTenant?.id, search],
    queryFn: () => apiGetPipeline(search.trim() || undefined),
    enabled: !!currentTenant?.id,
  });

  const rescore = useMutation({
    mutationFn: apiRescoreAllLeads,
    onSuccess: (r) => {
      toast.success(`Rescored ${r.rescored} lead${r.rescored === 1 ? "" : "s"}`);
      qc.invalidateQueries({ queryKey: ["crm"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Rescore failed")),
  });

  const data = pipeline.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="CRM" description={<>{data ? `${data.total_leads} leads` : "Leads"} across your sales stages. Drag a card or use its menu to move it.</>} />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <Input
              aria-label="Search leads"
              placeholder="Search leads..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-48 pl-9 text-xs"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => pipeline.refetch()} disabled={pipeline.isFetching} className="text-xs">
            <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", pipeline.isFetching && "animate-spin")} />
            Refresh
          </Button>
          {canManage && (
            <>
              <Button variant="outline" size="sm" onClick={() => rescore.mutate()} disabled={rescore.isPending} className="text-xs">
                {rescore.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
                Rescore
              </Button>
              <Button variant="outline" size="sm" onClick={() => setImportOpen(true)} className="text-xs">
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Import CSV
              </Button>
              <Button size="sm" onClick={() => setNewOpen(true)} className="text-xs">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                New lead
              </Button>
            </>
          )}
        </div>
      </div>

      <CrmTabs />

      {pipeline.isLoading ? (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {CRM_STAGES.map((s) => (
            <Skeleton key={s.value} className="h-64 w-64 shrink-0 bg-stone-200" />
          ))}
        </div>
      ) : pipeline.isError ? (
        <div className="rounded-lg border border-stone-200 p-8 text-center text-xs text-stone-500">
          Could not load the pipeline. {getApiErrorMessage(pipeline.error)}
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={() => pipeline.refetch()}>Retry</Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {(data?.stages ?? []).map((col) => (
            <section
              key={col.stage}
              aria-label={`${CRM_STAGES.find((s) => s.value === col.stage)?.label} column`}
              onDragOver={(e) => {
                if (!canManage) return;
                e.preventDefault();
                setDragOver(col.stage);
              }}
              onDragLeave={() => setDragOver((s) => (s === col.stage ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const id = e.dataTransfer.getData("text/plain");
                const lead = data?.stages.flatMap((s) => s.leads).find((l) => l.id === id);
                if (canManage && lead && lead.stage !== col.stage) mover.move(id, col.stage);
              }}
              className={cn(
                "w-64 shrink-0 rounded-lg border bg-stone-50/70 p-2.5 transition-colors",
                dragOver === col.stage
                  ? "border-stone-900"
                  : "border-border"
              )}
            >
              <header className="mb-2.5 px-1">
                <div className="flex items-center gap-2">
                  <span className={cn("h-2 w-2 rounded-full", columnAccent[col.stage])} />
                  <h2 className="text-xs font-semibold text-stone-800">
                    {CRM_STAGES.find((s) => s.value === col.stage)?.label}
                  </h2>
                  <span className="ml-auto font-mono text-[11px] text-stone-500">{col.count}</span>
                </div>
                <p className="mt-0.5 pl-4 text-[11px] font-mono text-stone-400">
                  {formatMoney(col.total_value, col.leads[0]?.currency ?? "INR")}
                </p>
              </header>
              <div className="space-y-2 min-h-16">
                {col.leads.length === 0 ? (
                  <p className="px-1 py-6 text-center text-[11px] text-stone-400">No leads</p>
                ) : (
                  col.leads.map((l) => <LeadCard key={l.id} lead={l} onMove={mover.move} />)
                )}
                {col.count > col.leads.length && (
                  <Link href={`/crm/leads?stage=${col.stage}`} className="block text-center text-[11px] text-stone-500 hover:underline">
                    +{col.count - col.leads.length} more
                  </Link>
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      <LeadFormDialog open={newOpen} onOpenChange={setNewOpen} />
      <ImportLeadsDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}
