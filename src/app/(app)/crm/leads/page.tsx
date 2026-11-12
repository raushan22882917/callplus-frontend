"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, Upload } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { CRM_STAGES, CrmStage, apiGetLeads } from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CrmTabs, EmptyState, ScoreBadge, StageBadge, formatMoney, selectClass } from "@/components/crm/common";
import { LeadFormDialog } from "@/components/crm/lead-form-dialog";
import { ImportLeadsDialog } from "@/components/crm/import-leads-dialog";
import { PageTitle } from "@/components/app/page-header"

const PAGE = 50;

function LeadsList() {
  const params = useSearchParams();
  const { currentTenant, hasPermission } = useAuthStore();
  const canManage = hasPermission("customers.manage");
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<CrmStage | "">((params.get("stage") as CrmStage) || "");
  const [source, setSource] = useState("");
  const [tag, setTag] = useState("");
  const [minScore, setMinScore] = useState("");
  const [page, setPage] = useState(0);
  const [newOpen, setNewOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const filters = {
    q: q.trim() || undefined,
    stage: stage || undefined,
    source: source.trim() || undefined,
    tag: tag.trim() || undefined,
    min_score: minScore ? Number(minScore) : undefined,
    limit: PAGE,
    offset: page * PAGE,
  };
  const leads = useQuery({
    queryKey: ["crm", "leads", currentTenant?.id, filters],
    queryFn: () => apiGetLeads(filters),
    enabled: !!currentTenant?.id,
  });
  const reset = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(0);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Leads" description={<>Search, filter and manage every lead.</>} />
        </div>
        {canManage && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-xs" onClick={() => setImportOpen(true)}>
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Import CSV
            </Button>
            <Button size="sm" className="text-xs" onClick={() => setNewOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New lead
            </Button>
          </div>
        )}
      </div>

      <CrmTabs />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 rounded-lg border border-border bg-card p-3">
        <div className="relative col-span-2 sm:col-span-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <Input aria-label="Search" placeholder="Name, email, phone" value={q} onChange={(e) => reset(setQ)(e.target.value)} className="h-9 pl-9 text-xs" />
        </div>
        <select aria-label="Stage" className={selectClass} value={stage} onChange={(e) => reset(setStage)(e.target.value as CrmStage | "")}>
          <option value="">All stages</option>
          {CRM_STAGES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <Input aria-label="Source" placeholder="Source" value={source} onChange={(e) => reset(setSource)(e.target.value)} className="h-9 text-xs" />
        <Input aria-label="Tag" placeholder="Tag" value={tag} onChange={(e) => reset(setTag)(e.target.value)} className="h-9 text-xs" />
        <Input aria-label="Minimum score" type="number" min={0} max={100} placeholder="Min score" value={minScore} onChange={(e) => reset(setMinScore)(e.target.value)} className="h-9 text-xs" />
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        {leads.isLoading ? (
          <div className="flex items-center justify-center py-14 gap-2 text-xs text-stone-500">
            <Spinner className="h-4 w-4 animate-spin" /> Loading leads...
          </div>
        ) : leads.isError ? (
          <EmptyState title="Could not load leads" hint={getApiErrorMessage(leads.error)} />
        ) : (leads.data ?? []).length === 0 ? (
          <EmptyState title="No leads found" hint="Create a lead, import a CSV, or adjust the filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-stone-50/70 text-stone-500">
                <tr>
                  {["Name", "Contact", "Stage", "Source", "Value", "Score", "Created"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium text-[11px] ">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {leads.data!.map((l) => (
                  <tr key={l.id} className="hover:bg-stone-50/80">
                    <td className="px-4 py-3">
                      <Link href={`/crm/leads/${l.id}`} className="font-semibold text-stone-900 hover:underline">{l.name}</Link>
                      {l.tags.length > 0 && <div className="text-[10px] text-stone-400 mt-0.5">{l.tags.join(", ")}</div>}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{l.phone || l.email || "—"}</td>
                    <td className="px-4 py-3"><StageBadge stage={l.stage} /></td>
                    <td className="px-4 py-3 text-stone-600">{l.source || "—"}</td>
                    <td className="px-4 py-3 font-mono">{parseFloat(l.value) > 0 ? formatMoney(l.value, l.currency) : "—"}</td>
                    <td className="px-4 py-3"><ScoreBadge score={l.score} /></td>
                    <td className="px-4 py-3 text-stone-500">{formatDate(l.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-stone-500">
        <span>Page {page + 1}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <Button variant="outline" size="sm" disabled={(leads.data?.length ?? 0) < PAGE} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      </div>

      <LeadFormDialog open={newOpen} onOpenChange={setNewOpen} />
      <ImportLeadsDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}

export default function LeadsPage() {
  return (
    <Suspense fallback={null}>
      <LeadsList />
    </Suspense>
  );
}
