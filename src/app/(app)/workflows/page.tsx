"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGetWorkflows, apiCreateWorkflow, apiUpdateWorkflow, apiGetWorkflowRecipes, type WorkflowRecipe } from "@/lib/api/endpoints";
import { RecipeCard, TurnOnDialog, describeWorkflow, recipeIcon } from "@/components/workflows/recipes";
import { useAuthStore } from "@/lib/stores/auth-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowUpRight } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link";
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";
import { PageTitle } from "@/components/app/page-header"

export default function WorkflowsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const { openAssistantDrawer } = useAssistantDrawerStore();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [chosen, setChosen] = useState<WorkflowRecipe | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("call_ended");
  // Matches the backend's actual engine (app/workflows/engine.py): an
  // ordered list of condition/action nodes evaluated against the trigger's
  // payload, not the {action, conditions} shape this used to show — that
  // one doesn't exist on the backend and would silently no-op.
  const [definitionJson, setDefinitionJson] = useState(
    JSON.stringify(
      {
        nodes: [
          {
            key: "has_duration",
            type: "condition",
            field: "duration_seconds",
            op: "exists",
            value: null,
          },
          {
            key: "log_note",
            type: "action",
            action: "add_customer_note",
            params: { note: "Call completed — duration: {{duration_seconds}}s" },
          },
        ],
      },
      null,
      2
    )
  );

  const workflowsQuery = useQuery({
    queryKey: ["workflows", currentTenant?.id],
    queryFn: apiGetWorkflows,
    enabled: !!currentTenant?.id,
  });

  const recipesQuery = useQuery({
    queryKey: ["workflow-recipes"],
    queryFn: apiGetWorkflowRecipes,
    enabled: !!currentTenant?.id,
    staleTime: Infinity,
  });

  const createWorkflowMutation = useMutation({
    mutationFn: apiCreateWorkflow,
    onSuccess: (wf) => {
      toast.success("Automation saved", { description: wf.name });
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
      setIsCreateOpen(false);
      setName("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not save the automation", {
        description: getApiErrorMessage(err, "The details you entered don't look right. Please check them."),
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiUpdateWorkflow(id, { is_active }),
    onSuccess: (updated) => {
      toast.success(updated.is_active ? "Turned on" : "Turned off");
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    let def = {};
    try {
      def = JSON.parse(definitionJson);
    } catch {
      toast.error("The steps are not valid JSON. Please check them.");
      return;
    }

    createWorkflowMutation.mutate({
      name: name.trim(),
      trigger,
      is_active: true,
      definition: def,
    });
  };

  const workflows = workflowsQuery.data || [];
  const recipes = recipesQuery.data || [];
  const usedRecipeIds = new Set(workflows.map((w) => (w.definition as { recipe?: string })?.recipe).filter(Boolean));
  const unused = recipes.filter((r) => !usedRecipeIds.has(r.id));
  const canManage = hasPermission("workflows.manage");
  const running = workflows.filter((w) => w.is_active).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Automations" description={<>Things that happen by themselves, so you don&apos;t have to remember. Switch one on. There is nothing to write.</>} />
          {!workflowsQuery.isLoading && workflows.length > 0 && (
            <p className="mt-2 text-[13px] text-stone-600">
              <span className="font-medium text-foreground">{running} on</span>
              {unused.length > 0 ? <span className="text-stone-500"> · {unused.length} you can add</span> : null}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => openAssistantDrawer("Look at my automations and tell me, in simple words, which ones would save a small shop the most time.")}
        >
          Ask AI
        </Button>
      </div>

      {workflowsQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-stone-500">
          <Spinner className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : workflows.length === 0 ? (
        <section aria-labelledby="start-here" className="space-y-4">
          <div className="rounded-xl border border-border bg-card px-5 py-4">
            <h2 id="start-here" className="text-[15px] font-semibold text-foreground">
              Nothing happens automatically yet
            </h2>
            <p className="mt-1 max-w-lg text-[13px] leading-relaxed text-stone-500">
              Choose one below. It takes about 30 seconds, and you can switch it off any time.
            </p>
          </div>
          <RecipeGrid recipes={recipes} canManage={canManage} onChoose={setChosen} />
        </section>
      ) : (
        <>
          <section aria-labelledby="running-now" className="space-y-3">
            <h2 id="running-now" className="text-[13px] font-medium text-stone-500">On now</h2>
            <ul className="space-y-3" aria-label="Your automations">
              {workflows.map((wf) => {
                const words = describeWorkflow(wf, recipes);
                const Icon = recipeIcon((wf.definition as { recipe?: string })?.recipe);
                return (
                  <li
                    key={wf.id}
                    className={cn(
                      "rounded-xl border border-border bg-card p-4",
                      wf.is_active && "border-l-2 border-l-[#2b84ff]"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                        wf.is_active ? "bg-[#2b84ff]/12 text-[var(--link)]" : "bg-stone-100 text-stone-500"
                      )}>
                        <Icon className="h-4 w-4" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link href={`/workflows/${wf.id}`} className="text-[15px] font-semibold text-foreground hover:underline">
                              {wf.name}
                            </Link>
                            <p className="mt-0.5 text-[12px] text-stone-500">{wf.is_active ? "Running" : "Paused"}</p>
                          </div>
                          <label className="flex min-h-11 items-center gap-2 text-[13px] font-medium text-stone-600">
                            {wf.is_active ? "On" : "Off"}
                            <Switch
                              aria-label={`${wf.name}: turn ${wf.is_active ? "off" : "on"}`}
                              checked={wf.is_active}
                              disabled={!canManage}
                              onCheckedChange={(is_active) => toggleMutation.mutate({ id: wf.id, is_active })}
                            />
                          </label>
                        </div>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          <div className="rounded-lg bg-stone-100 px-3 py-2">
                            <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">When</p>
                            <p className="mt-0.5 text-[13px] leading-relaxed text-stone-600">{words.when}</p>
                          </div>
                          <div className="rounded-lg bg-stone-100 px-3 py-2">
                            <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">Then</p>
                            <p className="mt-0.5 text-[13px] leading-relaxed text-stone-600">{words.then}</p>
                          </div>
                        </div>
                        <Link href={`/workflows/${wf.id}`} className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--link)] hover:underline">
                          See what it did <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {unused.length > 0 && (
            <section aria-labelledby="more-automations" className="space-y-3">
              <div>
                <h2 id="more-automations" className="text-[13px] font-medium text-stone-500">Add another</h2>
                <p className="mt-1 text-[13px] text-stone-500">These are ready. Turn one on when you want it.</p>
              </div>
              <RecipeGrid recipes={unused} canManage={canManage} onChoose={setChosen} />
            </section>
          )}
        </>
      )}

      {canManage && (
        <p className="text-[12px] text-stone-500">
          Technical person?{" "}
          <button type="button" className="font-medium text-[var(--link)] underline-offset-2 hover:underline" onClick={() => setIsCreateOpen(true)}>
            Write your own automation
          </button>
        </p>
      )}

      <TurnOnDialog recipe={chosen} onClose={() => setChosen(null)} />

      {/* For developers: an automation written by hand. */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Write your own automation</DialogTitle>
              <DialogDescription className="text-xs">
                For developers. Most people should pick a ready-made automation instead.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              <div className="space-y-1.5">
                <Label htmlFor="wf-name" className="text-xs text-stone-700">Name</Label>
                <Input id="wf-name" placeholder="e.g. Note after every call" value={name} onChange={(e) => setName(e.target.value)} className="text-xs" required />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wf-trigger" className="text-xs text-stone-700">When this happens</Label>
                <select
                  id="wf-trigger"
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-card px-3 text-xs text-stone-900 focus:outline-none"
                >
                  <option value="call_ended">A call ends</option>
                  <option value="ticket_created">A new ticket is opened</option>
                  <option value="customer_created">A new customer appears</option>
                  <option value="message_received">A message arrives</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wf-json" className="text-xs text-stone-700">Steps (JSON)</Label>
                <textarea
                  id="wf-json"
                  rows={6}
                  value={definitionJson}
                  onChange={(e) => setDefinitionJson(e.target.value)}
                  className="w-full rounded-md border border-input bg-card p-2.5 font-mono text-xs leading-relaxed text-stone-900 focus:outline-none"
                  required
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={createWorkflowMutation.isPending} className="text-xs">
                {createWorkflowMutation.isPending ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RecipeGrid({ recipes, canManage, onChoose }: { recipes: WorkflowRecipe[]; canManage: boolean; onChoose: (r: WorkflowRecipe) => void }) {
  if (recipes.length === 0) return null;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {recipes.map((r) => (
        <RecipeCard key={r.id} recipe={r} disabled={!canManage} onChoose={() => onChoose(r)} />
      ))}
    </div>
  );
}
