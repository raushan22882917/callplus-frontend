"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, Check, Plus, RotateCcw, Trash2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { CrmTask, apiDeleteTask, apiGetTasks, apiUpdateTask } from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CrmTabs, EmptyState, dueLabel, taskIcon, useMembers } from "@/components/crm/common";
import { TaskFormDialog } from "@/components/crm/task-form-dialog";
import { PageTitle } from "@/components/app/page-header"

type View = "overdue" | "today" | "open" | "done";
const views: { id: View; label: string }[] = [
  { id: "overdue", label: "Overdue" },
  { id: "today", label: "Due today" },
  { id: "open", label: "All open" },
  { id: "done", label: "Completed" },
];

export default function TasksPage() {
  const qc = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const canManage = hasPermission("customers.manage");
  const members = useMembers();
  const [view, setView] = useState<View>("overdue");
  const [formOpen, setFormOpen] = useState(false);

  const tasks = useQuery({
    queryKey: ["crm", "tasks", currentTenant?.id, view],
    queryFn: () =>
      apiGetTasks(
        view === "overdue" ? { due: "overdue" } : view === "today" ? { due: "today" } : { status: view === "done" ? "done" : "open" }
      ),
    enabled: !!currentTenant?.id,
  });

  const toggle = useMutation({
    mutationFn: (t: CrmTask) => apiUpdateTask(t.id, { status: t.status === "done" ? "open" : "done" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }),
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not update task")),
  });
  const remove = useMutation({
    mutationFn: apiDeleteTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }),
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not delete task")),
  });

  const list = tasks.data ?? [];
  const assignee = (id: string | null) => members.find((m) => m.user_id === id)?.full_name;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Follow-ups" description={<>Calls, messages and to-dos for your leads. Due times use your local time.</>} />
        </div>
        {canManage && (
          <Button size="sm" className="text-xs" onClick={() => setFormOpen(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            New task
          </Button>
        )}
      </div>

      <CrmTabs />

      <div className="flex gap-1.5 flex-wrap" role="tablist" aria-label="Task filter">
        {views.map((v) => (
          <button
            key={v.id}
            role="tab"
            aria-selected={view === v.id}
            onClick={() => setView(v.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              view === v.id
                ? "border-stone-900 bg-primary text-white "
                : "border-stone-200 text-stone-600 hover:bg-stone-100"
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        {tasks.isLoading ? (
          <div className="flex items-center justify-center py-14 gap-2 text-xs text-stone-500">
            <Spinner className="h-4 w-4 animate-spin" /> Loading tasks...
          </div>
        ) : tasks.isError ? (
          <EmptyState title="Could not load tasks" hint={getApiErrorMessage(tasks.error)} />
        ) : list.length === 0 ? (
          <EmptyState title="Nothing here" hint="No tasks match this view." />
        ) : (
          <ul className="divide-y divide-stone-200/60">
            {list.map((t) => {
              const Icon = taskIcon[t.type];
              const due = dueLabel(t.due_at, t.status === "done");
              return (
                <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <Icon className="h-4 w-4 shrink-0 text-stone-400" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-xs font-semibold text-stone-900", t.status === "done" && "line-through opacity-60")}>
                      {t.title}
                      {t.created_by_ai && <Bot className="ml-1.5 inline h-3 w-3 text-stone-500" aria-label="Created by AI agent" />}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      <span className={cn(due.overdue && "text-red-500 font-medium")}>{due.text}</span>
                      {assignee(t.assignee_user_id) && <> · {assignee(t.assignee_user_id)}</>}
                      {t.lead_id && (
                        <> · <Link href={`/crm/leads/${t.lead_id}`} className="hover:underline">View lead</Link></>
                      )}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0">
                      <Button variant="ghost" size="sm" aria-label={t.status === "done" ? "Reopen task" : "Mark done"} onClick={() => toggle.mutate(t)}>
                        {t.status === "done" ? <RotateCcw className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5 text-emerald-500" />}
                      </Button>
                      <Button variant="ghost" size="sm" aria-label="Delete task" onClick={() => window.confirm("Delete this task?") && remove.mutate(t.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
