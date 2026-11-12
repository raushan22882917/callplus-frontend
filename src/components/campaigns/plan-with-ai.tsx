"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { CalendarClock, Send, Sparkles, Users, MessageCircleQuestion } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { apiCreateCampaignFromPlan, apiPlanCampaign } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import type { CampaignPlan } from "@/lib/types/api"
import { formatDate } from "@/lib/utils"

type Msg = { role: "user" | "assistant"; content: string }

const FIRST: Msg = {
  role: "assistant",
  content: "Tell me what you want in your own words. For example: “Call everyone who booked for Friday and check if they can still come.” I will ask for anything missing, then set up the calls.",
}

const IDEAS = [
  "Call all my customers tomorrow at 11 AM and ask if they are happy with their last visit",
  "Remind people about their appointment and ask them to confirm",
  "Call new enquiries and find out what they need and their budget",
]

function audienceText(a: CampaignPlan["audience"]): string {
  if (a.type === "tag") return `Customers tagged ${a.tags.join(", ")}`
  if (a.type === "numbers") return `${a.numbers.length} number${a.numbers.length === 1 ? "" : "s"} you gave`
  return "All your customers with a phone number"
}

export function PlanWithAi({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient()
  const [messages, setMessages] = useState<Msg[]>([])
  const [draft, setDraft] = useState("")
  const [plan, setPlan] = useState<CampaignPlan | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" })
  }, [messages, plan])

  const reset = () => {
    setMessages([])
    setDraft("")
    setPlan(null)
  }

  const ask = useMutation({
    mutationFn: (history: Msg[]) => apiPlanCampaign(history),
    onSuccess: (res, history) => {
      setMessages([...history, { role: "assistant", content: res.reply }])
      setPlan(res.ready ? res.plan : null)
    },
    onError: (err) => toast.error("Could not reach the AI helper", { description: getApiErrorMessage(err) }),
  })

  const approve = useMutation({
    mutationFn: (p: CampaignPlan) => apiCreateCampaignFromPlan(p),
    onSuccess: (campaign) => {
      queryClient.invalidateQueries({ queryKey: ["campaigns"] })
      toast.success(campaign.status === "scheduled" ? "Scheduled" : "Calls are starting", {
        description: campaign.scheduled_at && campaign.status === "scheduled" ? `The AI will start calling on ${formatDate(campaign.scheduled_at)}.` : "Open the campaign to see each answer as it comes in.",
      })
      onOpenChange(false)
      reset()
    },
    onError: (err) => toast.error("Could not set up the calls", { description: getApiErrorMessage(err) }),
  })

  const send = (text: string) => {
    const t = text.trim()
    if (!t || ask.isPending) return
    const history: Msg[] = [...(messages.length ? messages : [FIRST]), { role: "user", content: t }]
    setMessages(history)
    setPlan(null)
    setDraft("")
    ask.mutate(history.filter((m) => m !== FIRST))
  }

  const shown = messages.length ? messages : [FIRST]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" /> Plan calls with AI
          </DialogTitle>
          <DialogDescription className="text-xs text-stone-500">
            Say what you need. The AI asks what is missing, then makes the plan. Nothing is called until you approve.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-[220px] flex-1 space-y-3 overflow-y-auto py-2">
          {shown.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={
                  m.role === "user"
                    ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-white"
                    : "max-w-[85%] rounded-2xl rounded-bl-sm bg-stone-100 px-3.5 py-2 text-sm text-stone-800"
                }
              >
                {m.content}
              </div>
            </div>
          ))}
          {ask.isPending && (
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <Spinner className="h-3.5 w-3.5 animate-spin" /> Thinking…
            </div>
          )}
          {!messages.length && (
            <div className="flex flex-wrap gap-2 pt-1">
              {IDEAS.map((idea) => (
                <button key={idea} type="button" onClick={() => send(idea)} className="rounded-full border border-stone-200 bg-card px-3 py-1.5 text-left text-xs text-stone-600 hover:bg-stone-50">
                  {idea}
                </button>
              ))}
            </div>
          )}

          {plan && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm">
              <p className="font-semibold text-stone-900">{plan.name}</p>
              {plan.goal && <p className="mt-1 text-stone-700">{plan.goal}</p>}
              <ul className="mt-3 space-y-2 text-xs text-stone-700">
                <li className="flex gap-2">
                  <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" /> {audienceText(plan.audience)}
                </li>
                <li className="flex gap-2">
                  <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  {plan.scheduled_at ? `Starts ${formatDate(plan.scheduled_at)}` : "Starts as soon as you approve"}
                </li>
                {plan.questions.length > 0 && (
                  <li className="flex gap-2">
                    <MessageCircleQuestion className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <span>
                      The AI will find out:
                      <ul className="mt-1 list-disc pl-4">
                        {plan.questions.map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ul>
                    </span>
                  </li>
                )}
              </ul>
              <div className="mt-4 flex items-center gap-2">
                <Button size="sm" disabled={approve.isPending} onClick={() => approve.mutate(plan)} className="bg-emerald-600 text-white hover:bg-emerald-700">
                  {approve.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                  {plan.scheduled_at ? "Approve and schedule" : "Approve and start calling"}
                </Button>
                <span className="text-[11px] text-stone-500">Want a change? Just type it below.</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(draft)
          }}
          className="flex items-center gap-2 border-t border-stone-200 pt-3"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type here…"
            aria-label="Your message"
            className="h-10 min-w-0 flex-1 rounded-full border border-stone-200 bg-card px-4 text-sm outline-none focus:border-stone-400"
          />
          <Button type="submit" size="sm" disabled={!draft.trim() || ask.isPending} aria-label="Send" className="h-10 w-10 rounded-full p-0">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
