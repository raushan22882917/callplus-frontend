"use client";

import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiGetUsers } from "@/lib/api/endpoints";
import { Mail, MessageCircle, Phone, SquareCheck } from "lucide-react";
import { CRM_STAGES, CrmStage, CrmTaskType } from "@/lib/api/crm";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/lib/stores/auth-store";
import { TabStrip } from "@/components/ui/tabs";

export const selectClass =
  "h-9 w-full rounded-lg border border-stone-200 bg-card px-3 text-xs text-stone-700 focus:border-stone-400 focus:outline-none";

export const stageLabel = (stage: CrmStage) =>
  CRM_STAGES.find((s) => s.value === stage)?.label ?? stage;

export function formatMoney(value: string | number, currency: string) {
  const n = typeof value === "string" ? parseFloat(value) : value;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(Number.isFinite(n) ? n : 0);
  } catch {
    return `${currency} ${n}`;
  }
}

const stageVariant: Record<CrmStage, "secondary" | "info" | "purple" | "warning" | "success" | "destructive"> = {
  new_lead: "secondary",
  contacted: "info",
  qualified: "info",
  demo: "purple",
  proposal: "purple",
  negotiation: "warning",
  won: "success",
  lost: "destructive",
};

export function StageBadge({ stage }: { stage: CrmStage }) {
  return (
    <Badge variant={stageVariant[stage]} className="text-[11px] font-medium">
      {stageLabel(stage)}
    </Badge>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  const variant = score >= 70 ? "success" : score >= 40 ? "warning" : "secondary";
  return (
    <Badge variant={variant} className="font-mono text-[11px]" title="Lead score (0-100)">
      {score}
    </Badge>
  );
}

const tabs = [
  { href: "/crm", label: "Pipeline" },
  { href: "/crm/leads", label: "Leads" },
  { href: "/crm/deals", label: "Deals" },
  { href: "/crm/tasks", label: "Tasks" },
];

export function CrmTabs() {
  const pathname = usePathname();
  const current = tabs.find((t) => (t.href === "/crm" ? pathname === "/crm" : pathname.startsWith(t.href)));
  return (
    <TabStrip
      label="CRM sections"
      active={current?.href ?? ""}
      items={tabs.map((t) => ({ id: t.href, label: t.label, href: t.href }))}
    />
  );
}

/** Team members for owner/assignee pickers. Empty if the caller can't list users. */
export function useMembers() {
  const tenantId = useAuthStore((s) => s.currentTenant?.id);
  const q = useQuery({
    queryKey: ["crm-members", tenantId],
    queryFn: apiGetUsers,
    enabled: !!tenantId,
    retry: false,
  });
  return (q.data ?? []).filter((m) => m.status === "active");
}

export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <p className="text-sm font-semibold text-stone-800">{title}</p>
      <p className="text-xs text-stone-400 max-w-sm mt-1">{hint}</p>
    </div>
  );
}

export function dueLabel(due: string | null, done: boolean) {
  if (!due) return { text: "No due date", overdue: false };
  const d = new Date(due);
  return {
    text: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(d),
    overdue: !done && d.getTime() < Date.now(),
  };
}

/** datetime-local value <-> ISO helpers */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

export const taskIcon: Record<CrmTaskType, typeof Phone> = {
  call: Phone,
  whatsapp: MessageCircle,
  email: Mail,
  todo: SquareCheck,
};
