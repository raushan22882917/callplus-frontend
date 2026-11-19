"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import {
  AgentWithUser,
  BusinessHours,
  BusinessWindow,
  apiCreateHoliday,
  apiDeleteHoliday,
  apiGetAgents,
  apiGetBusinessHours,
  apiGetHolidays,
  apiPreviewRouting,
  apiPutBusinessHours,
  apiUpdateAgent,
} from "@/lib/api/workspace";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyNote, StatusBadge, WorkspaceTabs, selectClass } from "@/components/workspace/common";
import { TransferTargetsCard } from "@/components/workspace/transfer-targets-card";
import { PageTitle } from "@/components/app/page-header"

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const csv = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);

function BusinessHoursCard({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["workspace", "hours"], queryFn: apiGetBusinessHours });
  const [draft, setDraft] = useState<BusinessHours | null>(null);
  const hours = draft ?? query.data;

  const save = useMutation({
    mutationFn: apiPutBusinessHours,
    onSuccess: (data) => {
      qc.setQueryData(["workspace", "hours"], data);
      setDraft(null);
      toast.success("Business hours saved");
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not save business hours")),
  });

  if (query.isLoading) return <Card className="p-6"><Spinner className="mx-auto h-5 w-5 animate-spin text-stone-400" /></Card>;
  if (query.isError || !hours) return <Card className="p-4 text-xs text-red-500">{getApiErrorMessage(query.error, "Could not load business hours")}</Card>;

  const edit = (patch: Partial<BusinessHours>) => setDraft({ ...hours, ...patch });
  const setWindow = (i: number, patch: Partial<BusinessWindow>) =>
    edit({ windows: hours.windows.map((w, idx) => (idx === i ? { ...w, ...patch } : w)) });

  return (
    <Card className="space-y-4 border border-border p-4">
      <div>
        <h2 className="text-sm font-semibold text-stone-900">Business hours</h2>
        <p className="text-[11px] text-stone-500">
          Transfers outside these windows (or on holidays) skip agents and use the fallback. With no windows set, the team is treated as always open.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="bh-tz" className="text-xs">Timezone (IANA)</Label>
          <Input id="bh-tz" value={hours.timezone} disabled={!canEdit} placeholder="Asia/Kolkata" onChange={(e) => edit({ timezone: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bh-fb" className="text-xs">When nobody can take the call</Label>
          {/* Voicemail recording was removed: an old "voicemail" setting shows, and saves, as a callback. */}
          <select id="bh-fb" className={selectClass} disabled={!canEdit} value={hours.fallback_action === "voicemail" ? "callback" : hours.fallback_action} onChange={(e) => edit({ fallback_action: e.target.value as BusinessHours["fallback_action"] })}>
            <option value="callback">Promise a callback</option>
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bh-msg" className="text-xs">Fallback message (optional)</Label>
        <Input id="bh-msg" value={hours.fallback_message ?? ""} disabled={!canEdit} onChange={(e) => edit({ fallback_message: e.target.value || null })} />
      </div>
      <div className="space-y-2">
        {hours.windows.length === 0 && <p className="text-xs text-stone-500">No windows: always open.</p>}
        {hours.windows.map((w, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <select aria-label="Weekday" className={`${selectClass} w-36`} disabled={!canEdit} value={w.weekday} onChange={(e) => setWindow(i, { weekday: Number(e.target.value) })}>
              {DAYS.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
            </select>
            <Input aria-label="Opens" type="time" className="w-28 text-xs" disabled={!canEdit} value={w.start} onChange={(e) => setWindow(i, { start: e.target.value })} />
            <span className="text-xs text-stone-500">to</span>
            <Input aria-label="Closes" type="time" className="w-28 text-xs" disabled={!canEdit} value={w.end} onChange={(e) => setWindow(i, { end: e.target.value })} />
            {canEdit && (
              <Button size="sm" variant="ghost" aria-label="Remove window" onClick={() => edit({ windows: hours.windows.filter((_, idx) => idx !== i) })}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ))}
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="text-xs" onClick={() => edit({ windows: [...hours.windows, { weekday: 0, start: "09:00", end: "17:00" }] })}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Add window
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={() => edit({ windows: [0, 1, 2, 3, 4].map((weekday) => ({ weekday, start: "09:00", end: "17:00" })) })}
            >
              Weekdays 9–5
            </Button>
          </div>
        )}
      </div>
      {canEdit && draft && (
        <div className="flex gap-2">
          <Button size="sm" className="text-xs" disabled={save.isPending} onClick={() => save.mutate(draft)}>
            {save.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Save hours
          </Button>
          <Button size="sm" variant="ghost" className="text-xs" onClick={() => setDraft(null)}>Discard</Button>
        </div>
      )}
    </Card>
  );
}

function HolidaysCard({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const [day, setDay] = useState("");
  const [name, setName] = useState("");
  const holidays = useQuery({ queryKey: ["workspace", "holidays"], queryFn: apiGetHolidays });
  const refresh = () => qc.invalidateQueries({ queryKey: ["workspace", "holidays"] });
  const add = useMutation({
    mutationFn: () => apiCreateHoliday(day, name),
    onSuccess: () => { setDay(""); setName(""); refresh(); },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not add holiday")),
  });
  const remove = useMutation({
    mutationFn: apiDeleteHoliday,
    onSuccess: refresh,
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not remove holiday")),
  });

  return (
    <Card className="space-y-3 border border-border p-4">
      <h2 className="text-sm font-semibold text-stone-900">Holidays</h2>
      {holidays.isLoading ? (
        <Spinner className="h-4 w-4 animate-spin text-stone-400" />
      ) : holidays.isError ? (
        <p className="text-xs text-red-500">{getApiErrorMessage(holidays.error, "Could not load holidays")}</p>
      ) : (holidays.data ?? []).length === 0 ? (
        <p className="text-xs text-stone-500">No holidays added.</p>
      ) : (
        <ul className="space-y-1 text-xs">
          {holidays.data!.map((h) => (
            <li key={h.id} className="flex items-center justify-between">
              <span><span className="font-mono">{h.day}</span> {h.name && `· ${h.name}`}</span>
              {canEdit && (
                <Button size="sm" variant="ghost" aria-label={`Remove ${h.day}`} onClick={() => remove.mutate(h.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="hol-day" className="text-xs">Date</Label>
            <Input id="hol-day" type="date" className="w-40 text-xs" value={day} onChange={(e) => setDay(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="hol-name" className="text-xs">Name</Label>
            <Input id="hol-name" className="w-44 text-xs" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <Button size="sm" className="text-xs" disabled={!day || add.isPending} onClick={() => add.mutate()}>Add</Button>
        </div>
      )}
    </Card>
  );
}

function AgentDialog({ agent, onClose }: { agent: AgentWithUser | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{ phone: string; skills: string; languages: string; departments: string; vip: boolean; max: number } | null>(null);
  const [forId, setForId] = useState<string | null>(null);
  if (agent && forId !== agent.user_id) {
    setForId(agent.user_id);
    setForm({
      phone: agent.phone_number ?? "",
      skills: agent.skills.join(", "),
      languages: agent.languages.join(", "),
      departments: agent.departments.join(", "),
      vip: agent.is_vip_handler,
      max: agent.max_concurrent,
    });
  }
  const save = useMutation({
    mutationFn: () =>
      apiUpdateAgent(agent!.user_id, {
        phone_number: form!.phone.trim() || null,
        skills: csv(form!.skills),
        languages: csv(form!.languages),
        departments: csv(form!.departments),
        is_vip_handler: form!.vip,
        max_concurrent: form!.max,
      }),
    onSuccess: () => {
      toast.success("Agent profile saved");
      qc.invalidateQueries({ queryKey: ["workspace"] });
      setForId(null);
      onClose();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not save agent")),
  });
  const set = (patch: Partial<NonNullable<typeof form>>) => setForm((f) => (f ? { ...f, ...patch } : f));

  return (
    <Dialog open={agent !== null} onOpenChange={(o) => { if (!o) { setForId(null); onClose(); } }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{agent?.full_name}</DialogTitle>
          <DialogDescription>Used when scoring who should take a transferred call. Separate values with commas.</DialogDescription>
        </DialogHeader>
        {form && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ag-phone" className="text-xs">Phone (E.164)</Label>
              <Input id="ag-phone" placeholder="+919876543210" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ag-lang" className="text-xs">Languages (e.g. en, hi, ta)</Label>
              <Input id="ag-lang" value={form.languages} onChange={(e) => set({ languages: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ag-skills" className="text-xs">Skills / issue types (e.g. billing, refunds)</Label>
              <Input id="ag-skills" value={form.skills} onChange={(e) => set({ skills: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ag-dept" className="text-xs">Departments</Label>
              <Input id="ag-dept" value={form.departments} onChange={(e) => set({ departments: e.target.value })} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Switch id="ag-vip" checked={form.vip} onCheckedChange={(v) => set({ vip: v })} />
                <Label htmlFor="ag-vip" className="text-xs">Handles VIP customers</Label>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="ag-max" className="text-xs">Max concurrent</Label>
                <Input id="ag-max" type="number" min={1} max={20} className="w-20" value={form.max} onChange={(e) => set({ max: Math.min(20, Math.max(1, Number(e.target.value) || 1)) })} />
              </div>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PreviewCard() {
  const [language, setLanguage] = useState("");
  const [department, setDepartment] = useState("");
  const [issue, setIssue] = useState("");
  const [vip, setVip] = useState(false);
  const preview = useMutation({
    mutationFn: () => apiPreviewRouting({ language, department, issue_type: issue, vip }),
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not preview routing")),
  });
  const r = preview.data;

  return (
    <Card className="space-y-3 border border-border p-4">
      <div>
        <h2 className="text-sm font-semibold text-stone-900">Test routing</h2>
        <p className="text-[11px] text-stone-500">See who a transfer would ring right now.</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <Input aria-label="Language" className="w-28 text-xs" placeholder="Language" value={language} onChange={(e) => setLanguage(e.target.value)} />
        <Input aria-label="Department" className="w-36 text-xs" placeholder="Department" value={department} onChange={(e) => setDepartment(e.target.value)} />
        <Input aria-label="Issue type" className="w-36 text-xs" placeholder="Issue type" value={issue} onChange={(e) => setIssue(e.target.value)} />
        <div className="flex items-center gap-2">
          <Switch id="pv-vip" checked={vip} onCheckedChange={setVip} />
          <Label htmlFor="pv-vip" className="text-xs">VIP</Label>
        </div>
        <Button size="sm" className="text-xs" disabled={preview.isPending} onClick={() => preview.mutate()}>Preview</Button>
      </div>
      {r && (
        <div className="text-xs">
          <p className="font-medium capitalize text-stone-900">
            {r.action === "legacy" ? "Ring all transfer targets (no agent profiles)" : r.action} <span className="font-normal text-stone-500">· {r.reason}</span>
          </p>
          {r.targets.length > 0 && (
            <ol className="mt-1 list-decimal space-y-0.5 pl-5">
              {r.targets.map((t) => (
                <li key={t.user_id}>{t.full_name ?? t.user_id} <span className="font-mono text-stone-500">{t.phone_number}</span> · score {t.score}</li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Card>
  );
}

export default function RoutingPage() {
  const { currentTenant, hasPermission } = useAuthStore();
  const canEditAgents = hasPermission("agents.manage");
  const canEditHours = hasPermission("settings.manage");
  const [editing, setEditing] = useState<AgentWithUser | null>(null);
  const agents = useQuery({ queryKey: ["workspace", "agents"], queryFn: apiGetAgents, enabled: !!currentTenant?.id });

  return (
    <div className="space-y-5">
      <div className="min-w-0 flex-1">
        <PageTitle title="Routing" description={<>Who takes transferred calls, and what happens when nobody can. Until at least one agent has a phone number, transfers ring your classic transfer targets.</>} />
      </div>

      <WorkspaceTabs />

      <div className="grid gap-4 lg:grid-cols-2">
        <BusinessHoursCard canEdit={canEditHours} />
        <HolidaysCard canEdit={canEditHours} />
      </div>

      <Card className="border border-border">
        <div className="border-b border-stone-200 p-4">
          <h2 className="text-sm font-semibold text-stone-900">Agents</h2>
        </div>
        {agents.isLoading ? (
          <div className="flex justify-center py-8"><Spinner className="h-5 w-5 animate-spin text-stone-400" /></div>
        ) : agents.isError ? (
          <p className="p-4 text-xs text-red-500">{getApiErrorMessage(agents.error, "Could not load agents")}</p>
        ) : (agents.data ?? []).length === 0 ? (
          <EmptyNote>No team members yet.</EmptyNote>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Agent</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Languages</th>
                  <th className="px-4 py-2 font-medium">Skills</th>
                  <th className="px-4 py-2 font-medium">Departments</th>
                  <th className="px-4 py-2 font-medium">Load</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {agents.data!.map((a) => (
                  <tr key={a.user_id} className="border-b border-stone-100 last:border-0">
                    <td className="px-4 py-2">
                      <div className="font-medium text-stone-900">{a.full_name}{a.is_vip_handler && " · VIP"}</div>
                      <div className="font-mono text-stone-500">{a.phone_number ?? "no phone"}</div>
                    </td>
                    <td className="px-4 py-2"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-2">{a.languages.join(", ") || "—"}</td>
                    <td className="px-4 py-2">{a.skills.join(", ") || "—"}</td>
                    <td className="px-4 py-2">{a.departments.join(", ") || "—"}</td>
                    <td className="px-4 py-2 tabular-nums">{a.active_calls}/{a.max_concurrent}</td>
                    <td className="px-4 py-2 text-right">
                      {canEditAgents && (
                        <Button size="sm" variant="ghost" aria-label={`Edit ${a.full_name}`} onClick={() => setEditing(a)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <TransferTargetsCard />

      <PreviewCard />
      <AgentDialog agent={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
