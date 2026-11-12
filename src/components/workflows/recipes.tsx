"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowRight, NotebookPen, PhoneMissed, PhoneOff, UserPlus, Zap, type LucideIcon } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { apiCreateFromRecipe, type WorkflowRecipe } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import type { Workflow } from "@/lib/types/api"

/** Plain words for what an automation does, for the list. Falls back to the event for hand-built ones. */
export function describeWorkflow(wf: Workflow, recipes: WorkflowRecipe[]): { when: string; then: string } {
  const id = (wf.definition as { recipe?: string })?.recipe
  const recipe = recipes.find((r) => r.id === id)
  if (recipe) return { when: recipe.when, then: recipe.then }
  const events: Record<string, string> = {
    call_ended: "A call ends",
    ticket_created: "A new ticket is opened",
    customer_created: "A new customer appears",
    message_received: "A message arrives",
  }
  return { when: events[wf.trigger] ?? "Something happens", then: "Your own custom steps run" }
}

const RECIPE_ICONS: Record<string, LucideIcon> = {
  missed_call_callback: PhoneMissed,
  failed_call_ticket: PhoneOff,
  new_customer_hello: UserPlus,
  note_every_call: NotebookPen,
}

export function recipeIcon(id: string | undefined): LucideIcon {
  return (id && RECIPE_ICONS[id]) || Zap
}

/** One ready-made automation, in words, with a single button. */
export function RecipeCard({ recipe, onChoose, disabled }: { recipe: WorkflowRecipe; onChoose: () => void; disabled?: boolean }) {
  const Icon = recipeIcon(recipe.id)
  return (
    <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4">
      <div>
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#2b84ff]/12 text-[var(--link)]">
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <h3 className="pt-1.5 text-[15px] font-semibold leading-snug text-foreground">{recipe.title}</h3>
        </div>
        <dl className="mt-3 space-y-2 text-[13px] leading-relaxed">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">When</dt>
            <dd className="text-stone-600">{recipe.when}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-stone-500">Then</dt>
            <dd className="text-stone-600">{recipe.then}</dd>
          </div>
        </dl>
      </div>
      <Button type="button" size="sm" className="mt-4 self-start" onClick={onChoose} disabled={disabled}>
        Turn on <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}

/** Asks the one or two questions (if any), then switches the automation on. */
export function TurnOnDialog({ recipe, onClose }: { recipe: WorkflowRecipe | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [answers, setAnswers] = useState<Record<string, string>>({})

  const create = useMutation({
    mutationFn: () => apiCreateFromRecipe({ recipe: recipe!.id, answers }),
    onSuccess: () => {
      toast.success("Turned on", { description: recipe!.title })
      queryClient.invalidateQueries({ queryKey: ["workflows"] })
      setAnswers({})
      onClose()
    },
    onError: (err) => toast.error("Couldn't turn it on", { description: getApiErrorMessage(err, "Please try again.") }),
  })

  return (
    <Dialog open={recipe !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {recipe ? (
          <>
            <DialogHeader>
              <DialogTitle>{recipe.title}</DialogTitle>
              <DialogDescription>
                <span className="block">
                  <strong className="text-stone-700">When:</strong> {recipe.when}
                </span>
                <span className="block">
                  <strong className="text-stone-700">Then:</strong> {recipe.then}
                </span>
              </DialogDescription>
            </DialogHeader>

            {recipe.questions.map((q) => {
              const current = answers[q.key] ?? q.default
              return (
                <fieldset key={q.key} className="space-y-2">
                  <legend className="text-sm font-medium text-stone-800">{q.label}</legend>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={q.label}>
                    {q.choices.map((c) => (
                      <Button
                        key={c.value}
                        type="button"
                        size="sm"
                        variant={current === c.value ? "default" : "outline"}
                        aria-pressed={current === c.value}
                        onClick={() => setAnswers({ ...answers, [q.key]: c.value })}
                      >
                        {c.label}
                      </Button>
                    ))}
                  </div>
                </fieldset>
              )
            })}

            <p className="text-xs text-stone-500">You can switch it off any time from the list.</p>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={onClose}>
                Not now
              </Button>
              <Button type="button" disabled={create.isPending} onClick={() => create.mutate()}>
                {create.isPending ? (
                  <>
                    <Spinner className="h-3.5 w-3.5 animate-spin" /> Turning on…
                  </>
                ) : (
                  "Turn it on"
                )}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
