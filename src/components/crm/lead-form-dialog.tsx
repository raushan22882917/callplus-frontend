"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner"
import {
  CRM_STAGES,
  CrmLead,
  CrmStage,
  apiCreateCompany,
  apiCreateLead,
  apiGetCompanies,
  apiUpdateLead,
} from "@/lib/api/crm";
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

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead?: CrmLead | null;
}

export function LeadFormDialog({ open, onOpenChange, lead }: Props) {
  const qc = useQueryClient();
  const tenantId = useAuthStore((s) => s.currentTenant?.id);
  const members = useMembers();
  const companies = useQuery({
    queryKey: ["crm-companies", tenantId],
    queryFn: apiGetCompanies,
    enabled: open && !!tenantId,
  });

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company_id: "",
    new_company: "",
    owner_user_id: "",
    stage: "new_lead" as CrmStage,
    source: "",
    tags: "",
    value: "0",
    currency: "INR",
    custom: "",
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      name: lead?.name ?? "",
      email: lead?.email ?? "",
      phone: lead?.phone ?? "",
      company_id: lead?.company_id ?? "",
      new_company: "",
      owner_user_id: lead?.owner_user_id ?? "",
      stage: lead?.stage ?? "new_lead",
      source: lead?.source ?? "",
      tags: (lead?.tags ?? []).join(", "),
      value: lead ? String(parseFloat(lead.value)) : "0",
      currency: lead?.currency ?? "INR",
      custom: lead && Object.keys(lead.custom_fields).length ? JSON.stringify(lead.custom_fields, null, 2) : "",
    });
  }, [open, lead]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: async () => {
      let custom: Record<string, unknown> = {};
      if (form.custom.trim()) {
        try {
          const parsed = JSON.parse(form.custom);
          if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error();
          custom = parsed;
        } catch {
          throw new Error("Custom fields must be a JSON object");
        }
      }
      let company_id: string | null = form.company_id || null;
      if (form.new_company.trim()) {
        company_id = (await apiCreateCompany(form.new_company.trim())).id;
      }
      const payload = {
        name: form.name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        company_id,
        owner_user_id: form.owner_user_id || null,
        source: form.source.trim() || null,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        custom_fields: custom,
        value: Number(form.value) || 0,
        currency: form.currency.toUpperCase(),
      };
      return lead ? apiUpdateLead(lead.id, payload) : apiCreateLead({ ...payload, stage: form.stage });
    },
    onSuccess: () => {
      toast.success(lead ? "Lead updated" : "Lead created");
      qc.invalidateQueries({ queryKey: ["crm"] });
      qc.invalidateQueries({ queryKey: ["crm-companies"] });
      onOpenChange(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not save lead")),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{lead ? "Edit lead" : "New lead"}</DialogTitle>
          <DialogDescription>Contact details, pipeline stage and ownership.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim()) return toast.error("Name is required");
            save.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="lead-name">Name</Label>
            <Input id="lead-name" value={form.name} onChange={set("name")} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lead-email">Email</Label>
              <Input id="lead-email" type="email" value={form.email} onChange={set("email")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-phone">Phone</Label>
              <Input id="lead-phone" value={form.phone} onChange={set("phone")} placeholder="+91..." />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lead-company">Company</Label>
              <select id="lead-company" className={selectClass} value={form.company_id} onChange={set("company_id")}>
                <option value="">None</option>
                {(companies.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-new-company">Or new company</Label>
              <Input id="lead-new-company" value={form.new_company} onChange={set("new_company")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {!lead && (
              <div className="space-y-1.5">
                <Label htmlFor="lead-stage">Stage</Label>
                <select id="lead-stage" className={selectClass} value={form.stage} onChange={set("stage")}>
                  {CRM_STAGES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="lead-owner">Owner</Label>
              <select id="lead-owner" className={selectClass} value={form.owner_user_id} onChange={set("owner_user_id")}>
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1 space-y-1.5">
              <Label htmlFor="lead-source">Source</Label>
              <Input id="lead-source" value={form.source} onChange={set("source")} placeholder="website" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-value">Value</Label>
              <Input id="lead-value" type="number" min="0" step="any" value={form.value} onChange={set("value")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-currency">Currency</Label>
              <Input id="lead-currency" maxLength={3} value={form.currency} onChange={set("currency")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lead-tags">Tags (comma separated)</Label>
            <Input id="lead-tags" value={form.tags} onChange={set("tags")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lead-custom">Custom fields (JSON object)</Label>
            <textarea
              id="lead-custom"
              value={form.custom}
              onChange={set("custom")}
              rows={3}
              placeholder='{"budget": "5L", "team_size": 12}'
              className="w-full rounded-lg border border-stone-200 bg-card px-3 py-2 font-mono text-xs focus:outline-none focus:border-stone-400"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {lead ? "Save changes" : "Create lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
