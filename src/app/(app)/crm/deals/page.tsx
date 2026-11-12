"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { CRM_STAGES, CrmDeal, CrmStage, apiDeleteDeal, apiGetDeals, apiUpdateDeal } from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CrmTabs, EmptyState, StageBadge, formatMoney, selectClass, useMembers } from "@/components/crm/common";
import { DealFormDialog } from "@/components/crm/deal-form-dialog";
import { PageTitle } from "@/components/app/page-header"

export default function DealsPage() {
  const qc = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const canManage = hasPermission("customers.manage");
  const members = useMembers();
  const [stage, setStage] = useState<CrmStage | "">("");
  const [editing, setEditing] = useState<CrmDeal | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const deals = useQuery({
    queryKey: ["crm", "deals", currentTenant?.id, stage],
    queryFn: () => apiGetDeals(stage || undefined),
    enabled: !!currentTenant?.id,
  });

  const changeStage = useMutation({
    mutationFn: (v: { id: string; stage: CrmStage }) => apiUpdateDeal(v.id, { stage: v.stage }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }),
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not update deal")),
  });
  const remove = useMutation({
    mutationFn: apiDeleteDeal,
    onSuccess: () => {
      toast.success("Deal deleted");
      qc.invalidateQueries({ queryKey: ["crm"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not delete deal")),
  });

  const list = deals.data ?? [];
  const open = list.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const sum = (items: CrmDeal[]) => items.reduce((a, d) => a + parseFloat(d.value), 0);
  const currency = list[0]?.currency ?? "INR";
  const ownerName = (id: string | null) => members.find((m) => m.user_id === id)?.full_name ?? "—";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Deals" description={<>{list.length} deals, {formatMoney(sum(open), currency)} open pipeline value.</>} />
        </div>
        <div className="flex items-center gap-2">
          <select aria-label="Filter by stage" className={`${selectClass} w-40`} value={stage} onChange={(e) => setStage(e.target.value as CrmStage | "")}>
            <option value="">All stages</option>
            {CRM_STAGES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          {canManage && (
            <Button size="sm" className="text-xs" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New deal
            </Button>
          )}
        </div>
      </div>

      <CrmTabs />

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        {deals.isLoading ? (
          <div className="flex items-center justify-center py-14 gap-2 text-xs text-stone-500">
            <Spinner className="h-4 w-4 animate-spin" /> Loading deals...
          </div>
        ) : deals.isError ? (
          <EmptyState title="Could not load deals" hint={getApiErrorMessage(deals.error)} />
        ) : list.length === 0 ? (
          <EmptyState title="No deals yet" hint="Create a deal to track revenue opportunities." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-stone-50/70 text-stone-500">
                <tr>
                  {["Deal", "Stage", "Value", "Expected close", "Owner", ""].map((h, i) => (
                    <th key={i} className="px-4 py-3 font-medium text-[11px] ">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {list.map((d) => (
                  <tr key={d.id} className="hover:bg-stone-50/80">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-stone-900">{d.title}</div>
                      {d.lead_id && (
                        <Link href={`/crm/leads/${d.lead_id}`} className="text-[11px] text-stone-500 hover:underline">View lead</Link>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canManage ? (
                        <select
                          aria-label={`Stage for ${d.title}`}
                          className={`${selectClass} w-36`}
                          value={d.stage}
                          onChange={(e) => changeStage.mutate({ id: d.id, stage: e.target.value as CrmStage })}
                        >
                          {CRM_STAGES.map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                      ) : (
                        <StageBadge stage={d.stage} />
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono">{formatMoney(d.value, d.currency)}</td>
                    <td className="px-4 py-3 text-stone-600">{d.expected_close_date ? formatDate(d.expected_close_date) : "—"}</td>
                    <td className="px-4 py-3 text-stone-600">{ownerName(d.owner_user_id)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {canManage && (
                        <>
                          <Button variant="ghost" size="sm" aria-label={`Edit ${d.title}`} onClick={() => { setEditing(d); setFormOpen(true); }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${d.title}`}
                            onClick={() => window.confirm(`Delete deal "${d.title}"?`) && remove.mutate(d.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DealFormDialog open={formOpen} onOpenChange={setFormOpen} deal={editing} />
    </div>
  );
}
