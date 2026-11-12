"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner"
import { CRM_STAGES, CrmDeal, CrmStage, apiCreateDeal, apiGetLeads, apiUpdateDeal } from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { selectClass, useMembers } from "@/components/crm/common";

export function DealFormDialog({
  open,
  onOpenChange,
  deal,
  leadId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: CrmDeal | null;
  leadId?: string;
}) {
  const qc = useQueryClient();
  const tenantId = useAuthStore((s) => s.currentTenant?.id);
  const members = useMembers();
  const leads = useQuery({
    queryKey: ["crm", "leads", tenantId, "picker"],
    queryFn: () => apiGetLeads({ limit: 200 }),
    enabled: open && !!tenantId && !leadId,
  });
  const [form, setForm] = useState({
    title: "",
    lead_id: "",
    owner_user_id: "",
    stage: "qualified" as CrmStage,
    value: "0",
    currency: "INR",
    close: "",
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      title: deal?.title ?? "",
      lead_id: deal?.lead_id ?? leadId ?? "",
      owner_user_id: deal?.owner_user_id ?? "",
      stage: deal?.stage ?? "qualified",
      value: deal ? String(parseFloat(deal.value)) : "0",
      currency: deal?.currency ?? "INR",
      close: deal?.expected_close_date ?? "",
    });
  }, [open, deal, leadId]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        title: form.title.trim(),
        lead_id: form.lead_id || null,
        owner_user_id: form.owner_user_id || null,
        stage: form.stage,
        value: Number(form.value) || 0,
        currency: form.currency.toUpperCase(),
        expected_close_date: form.close || null,
      };
      return deal ? apiUpdateDeal(deal.id, payload) : apiCreateDeal(payload);
    },
    onSuccess: () => {
      toast.success(deal ? "Deal updated" : "Deal created");
      qc.invalidateQueries({ queryKey: ["crm"] });
      onOpenChange(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not save deal")),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{deal ? "Edit deal" : "New deal"}</DialogTitle>
          <DialogDescription>Value, stage and expected close date.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.title.trim()) return toast.error("Title is required");
            save.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="deal-title">Title</Label>
            <Input id="deal-title" value={form.title} onChange={set("title")} required />
          </div>
          {!leadId && (
            <div className="space-y-1.5">
              <Label htmlFor="deal-lead">Lead</Label>
              <select id="deal-lead" className={selectClass} value={form.lead_id} onChange={set("lead_id")}>
                <option value="">None</option>
                {(leads.data ?? []).map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="deal-value">Value</Label>
              <Input id="deal-value" type="number" min="0" step="any" value={form.value} onChange={set("value")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deal-currency">Currency</Label>
              <Input id="deal-currency" maxLength={3} value={form.currency} onChange={set("currency")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="deal-stage">Stage</Label>
              <select id="deal-stage" className={selectClass} value={form.stage} onChange={set("stage")}>
                {CRM_STAGES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deal-close">Expected close</Label>
              <Input id="deal-close" type="date" value={form.close} onChange={set("close")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deal-owner">Owner</Label>
            <select id="deal-owner" className={selectClass} value={form.owner_user_id} onChange={set("owner_user_id")}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {deal ? "Save changes" : "Create deal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
