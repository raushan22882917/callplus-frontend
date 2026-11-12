"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Send } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { AiWrite } from "@/components/ai/ai-write"
import { ChannelIcon } from "@/components/channels/channel-meta"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { apiGetFollowUpOptions, apiSendFollowUp, type FollowUpVia } from "@/lib/api/channels"
import { getApiErrorMessage } from "@/lib/api/client"
import { cn } from "@/lib/utils"

const WAYS: { via: FollowUpVia; label: string }[] = [
  { via: "whatsapp", label: "WhatsApp" },
  { via: "sms", label: "SMS" },
  { via: "email", label: "Email" },
]

/**
 * After a call: message the customer on WhatsApp, SMS or email, from the same inbox. The message is saved in
 * that channel's own conversation, so their answer comes back there.
 */
export function FollowUp({
  conversationId,
  aboutTheCall,
  onOpenConversation,
  onCall,
}: {
  conversationId: string
  /** A few words on what the call was about, for the AI writer. */
  aboutTheCall?: string
  onOpenConversation?: (id: string) => void
  /** Shows a Call tile next to the messaging ones, so every way of reaching them is in one row. */
  onCall?: () => void
}) {
  const queryClient = useQueryClient()
  const options = useQuery({ queryKey: ["follow-up-options", conversationId], queryFn: () => apiGetFollowUpOptions(conversationId) })
  const [via, setVia] = useState<FollowUpVia>("whatsapp")
  const [text, setText] = useState("")
  const [subject, setSubject] = useState("")
  const [templateId, setTemplateId] = useState("")

  const send = useMutation({
    mutationFn: () => apiSendFollowUp(conversationId, { via, text, subject: via === "email" ? subject : undefined, template_id: templateId || undefined }),
    onSuccess: (result) => {
      const where = WAYS.find((w) => w.via === result.channel)?.label ?? "the customer"
      toast.success(`Sent on ${where}`, {
        description: "Their reply will show up in that conversation.",
        action: onOpenConversation ? { label: "Open it", onClick: () => onOpenConversation(result.conversation_id) } : undefined,
      })
      setText("")
      setSubject("")
      setTemplateId("")
      queryClient.invalidateQueries({ queryKey: ["channel-inbox"] })
      queryClient.invalidateQueries({ queryKey: ["follow-up-options", conversationId] })
    },
    onError: (err) => toast.error("Not sent", { description: getApiErrorMessage(err, "Please try again.") }),
  })

  if (options.isLoading) {
    return <div className="border-t border-stone-200 p-4 text-xs text-stone-500">Loading…</div>
  }
  if (options.isError || !options.data) {
    return <p className="border-t border-stone-200 p-4 text-xs text-stone-500">{getApiErrorMessage(options.error, "Could not load the follow-up options.")}</p>
  }

  const o = options.data
  const current = o[via]
  const name = o.customer.name || "the customer"
  const wa = o.whatsapp
  const needsTemplate = via === "whatsapp" && wa.available && !wa.window_open
  const canSend =
    current.available &&
    !send.isPending &&
    (needsTemplate ? !!templateId : via === "whatsapp" && templateId ? true : text.trim().length > 0)

  return (
    <section aria-label={`Follow up with ${name}`} className="space-y-3 border-t border-stone-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-stone-800">Follow up with {name}</p>
      </div>

      <div role="group" aria-label="How to reach them" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {onCall ? (
          <button
            type="button"
            onClick={onCall}
            className="flex items-center gap-2 rounded-lg border border-stone-200 bg-card px-3 py-2 text-left text-[13px] font-medium text-stone-800 shadow-sm transition-colors hover:bg-stone-50"
          >
            <ChannelIcon channel="voice" className="h-7 w-7" />
            Call
          </button>
        ) : null}
        {WAYS.map(({ via: v, label }) => {
          const on = via === v
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              onClick={() => setVia(v)}
              className={cn(
                "flex items-center gap-2 rounded-2xl px-3 py-2 text-left text-[13px] font-semibold text-stone-800 transition-transform",
                on
                  ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
                  : "hover:bg-stone-50",
                !o[v].available && !on && "opacity-60",
              )}
            >
              <ChannelIcon channel={v} className="h-7 w-7" />
              {label}
            </button>
          )
        })}
      </div>

      {!current.available ? (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          {current.reason}
        </p>
      ) : (
        <div className="space-y-2">
          {via === "email" ? (
            <Input aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject (optional): Following up on your call" maxLength={200} />
          ) : null}

          {via === "whatsapp" && wa.templates.length > 0 ? (
            <div className="space-y-1">
              {needsTemplate ? (
                <p className="text-xs text-stone-600">They haven&apos;t written to you on WhatsApp in the last 24 hours, so WhatsApp only allows an approved template.</p>
              ) : (
                <p className="text-xs text-stone-500">Or send an approved template instead of typing:</p>
              )}
              <select
                aria-label="Approved template"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="h-9 w-full rounded-xl border border-input bg-card px-3 text-[13px]"
              >
                <option value="">{needsTemplate ? "Choose a template…" : "No template, I will type a message"}</option>
                {wa.templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              {templateId ? <p className="rounded-xl bg-stone-50 p-2 text-xs text-stone-600">{wa.templates.find((t) => t.id === templateId)?.preview}</p> : null}
            </div>
          ) : needsTemplate ? (
            <p role="status" className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              WhatsApp only allows an approved template to start a chat. Create and approve one under WhatsApp → Message templates first.
            </p>
          ) : null}

          {!(via === "whatsapp" && (needsTemplate || templateId)) ? (
            <>
              <div className="flex justify-end">
                <AiWrite kind="message" label="Write with AI" value={text} onApply={setText} context={{ Customer: name, "About the call": aboutTheCall ?? "", Channel: WAYS.find((w) => w.via === via)?.label ?? "" }} />
              </div>
              <Textarea
                aria-label="Message"
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={4000}
                placeholder={`Write your message to ${name}`}
                className="resize-none"
              />
            </>
          ) : null}

          <div className="flex justify-end">
            <Button type="button" size="sm" disabled={!canSend} onClick={() => send.mutate()}>
              {send.isPending ? <Spinner className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send on {WAYS.find((w) => w.via === via)?.label}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
