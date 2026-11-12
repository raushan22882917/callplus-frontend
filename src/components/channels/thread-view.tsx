"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, ArrowLeft, Bot, Check, CheckCheck, Clock, Hand, PhoneCall, Send, User, UserCog } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { CallDialog } from "@/components/channels/call-dialog"
import { TemplatePicker } from "@/components/whatsapp/template-picker"
import { FollowUp } from "./follow-up"
import { ChannelIcon, channelMeta } from "@/components/channels/channel-meta"
import {
  apiClickToCall,
  apiGetThread,
  apiMarkThreadRead,
  apiReplyToThread,
  apiSetThreadAI,
  type ThreadMessage,
} from "@/lib/api/channels"
import { getApiErrorMessage } from "@/lib/api/client"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn, formatDate } from "@/lib/utils"
import { AiWrite } from "@/components/ai/ai-write";

function senderLabel(m: ThreadMessage) {
  if (m.sender === "customer") return "Customer"
  if (m.sender === "ai_agent") return "AI agent"
  return "Team"
}

function SenderIcon({ sender }: { sender: ThreadMessage["sender"] }) {
  const Icon = sender === "customer" ? User : sender === "ai_agent" ? Bot : UserCog
  return <Icon className="h-3 w-3" />
}

/** WhatsApp-style ticks for messages we sent; the provider's reason when it failed. */
function DeliveryState({ m }: { m: ThreadMessage }) {
  if (m.direction !== "outbound" || !m.delivery_status) return null
  if (m.delivery_status === "failed")
    return (
      <p className="mt-1 flex items-start gap-1 rounded bg-foreground/15 px-1.5 py-1 text-[11px]">
        <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
        <span>Not delivered{m.delivery_error ? `: ${m.delivery_error}` : ""}</span>
      </p>
    )
  const label = { sent: "Sent", delivered: "Delivered", read: "Read" }[m.delivery_status] ?? m.delivery_status
  const Icon = m.delivery_status === "sent" ? Check : m.delivery_status === "read" || m.delivery_status === "delivered" ? CheckCheck : Clock
  return (
    <span className={cn("mt-0.5 flex items-center justify-end gap-0.5 text-[10px] opacity-80", m.delivery_status === "read" && "text-sky-200 opacity-100")} title={label}>
      <Icon className="h-3 w-3" /> {label}
    </span>
  )
}

export function ThreadView({ conversationId, onBack, onOpenConversation }: { conversationId: string; onBack: () => void; onOpenConversation?: (id: string) => void }) {
  const queryClient = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const [draft, setDraft] = useState("")
  const [callOpen, setCallOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const threadQuery = useQuery({
    queryKey: ["channel-thread", currentTenant?.id, conversationId],
    queryFn: () => apiGetThread(conversationId),
    enabled: !!currentTenant?.id,
    refetchInterval: 10_000,
  })

  const readMutation = useMutation({
    mutationFn: () => apiMarkThreadRead(conversationId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["channel-inbox"] }),
  })
  const { mutate: markRead } = readMutation

  const thread = threadQuery.data
  const unread = thread?.conversation.unread_count ?? 0
  const messageCount = thread?.messages.length ?? 0

  useEffect(() => {
    if (unread > 0) markRead()
  }, [unread, markRead, conversationId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messageCount, conversationId])

  const replyMutation = useMutation({
    mutationFn: (text: string) => apiReplyToThread(conversationId, text),
    onSuccess: () => {
      setDraft("")
      queryClient.invalidateQueries({ queryKey: ["channel-thread"] })
      queryClient.invalidateQueries({ queryKey: ["channel-inbox"] })
    },
    onError: (err) => toast.error("Reply not sent", { description: getApiErrorMessage(err) }),
  })

  const aiMutation = useMutation({
    mutationFn: (active: boolean) => apiSetThreadAI(conversationId, active),
    onSuccess: (_, active) => {
      toast.success(active ? "Handed back to the AI agent" : "You've taken over. The AI agent won't reply here.")
      queryClient.invalidateQueries({ queryKey: ["channel-thread"] })
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  })

  const callMutation = useMutation({
    mutationFn: apiClickToCall,
    onSuccess: (res) => {
      toast.success(res.mode === "ai" ? "AI call started" : "Calling your phone first")
      setCallOpen(false)
      queryClient.invalidateQueries({ queryKey: ["calls"] })
    },
    onError: (err) => toast.error("Call failed", { description: getApiErrorMessage(err) }),
  })

  if (threadQuery.isLoading) {
    return (
      <div className="flex-1 space-y-3 p-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="ml-auto h-16 w-2/3" />
      </div>
    )
  }
  if (threadQuery.isError || !thread) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-stone-500">
        <p>{getApiErrorMessage(threadQuery.error, "Could not load this conversation.")}</p>
        <Button size="sm" variant="outline" onClick={() => threadQuery.refetch()}>
          Retry
        </Button>
      </div>
    )
  }

  const convo = thread.conversation
  const phone = convo.customer?.phone
  const canReply = thread.can_reply && hasPermission("conversations.manage")

  const send = () => {
    const text = draft.trim()
    if (text && !replyMutation.isPending) replyMutation.mutate(text)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-stone-200 px-4 py-3">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onBack} aria-label="Back to inbox">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <ChannelIcon channel={convo.channel} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-stone-900">
            {convo.customer?.name ?? "Anonymous visitor"}
          </p>
          <p className="truncate text-xs text-stone-500">
            {channelMeta(convo.channel).label}
            {convo.subject ? ` · ${convo.subject}` : ""}
            {convo.contact_address ? ` · ${convo.contact_address}` : ""}
          </p>
        </div>
        {phone && hasPermission("calls.manage") && (
          <Button size="sm" variant="outline" onClick={() => setCallOpen(true)}>
            <PhoneCall className="mr-1.5 h-3.5 w-3.5" />
            Call
          </Button>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-stone-50/60 p-4" role="log" aria-live="polite">
        {thread.messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500">No messages in this conversation yet.</p>
        ) : (
          thread.messages.map((m) => {
            const inbound = m.direction === "inbound"
            return (
              <div key={m.id} className={cn("flex", inbound ? "justify-start" : "justify-end")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-lg px-3.5 py-2 text-sm sm:max-w-[70%]",
                    inbound
                      ? "border border-stone-200 bg-card text-stone-900 "
                      : m.sender === "ai_agent"
                        ? "bg-primary text-white"
                        : "bg-primary text-white"
                  )}
                >
                  <div className="mb-0.5 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide opacity-70">
                    <SenderIcon sender={m.sender} />
                    {senderLabel(m)} · {formatDate(m.created_at)}
                  </div>
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  <DeliveryState m={m} />
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {canReply && thread.ai_paused_until ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 ">
          <Hand className="h-3.5 w-3.5" />
          <span className="flex-1">
            Your team is handling this chat, so the AI agent is quiet. It comes back on {formatDate(thread.ai_paused_until)} if nobody replies.
          </span>
          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={aiMutation.isPending} onClick={() => aiMutation.mutate(true)}>
            <Bot className="mr-1 h-3.5 w-3.5" /> Hand back to AI
          </Button>
        </div>
      ) : canReply && thread.messages.some((m) => m.sender === "ai_agent") ? (
        <div className="flex items-center gap-2 border-t border-stone-200 px-3 py-1.5 text-[11px] text-stone-500">
          <Bot className="h-3.5 w-3.5 text-stone-500" />
          <span className="flex-1">The AI agent is answering. Sending a reply takes over automatically.</span>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px]" disabled={aiMutation.isPending} onClick={() => aiMutation.mutate(false)}>
            <Hand className="mr-1 h-3 w-3" /> Take over
          </Button>
        </div>
      ) : null}

      {canReply && thread.whatsapp_window_open === false ? (
        <TemplatePicker conversationId={conversationId} />
      ) : canReply ? (
        <form
          className="flex items-end gap-2 border-t border-stone-200 p-3"
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex justify-end">
              <AiWrite
                kind="reply"
                label="Write a reply"
                value={draft}
                onApply={setDraft}
                context={{ "Customer message": [...thread.messages].reverse().find((m) => m.direction === "inbound" && m.text)?.text ?? "", Channel: channelMeta(convo.channel).label }}
              />
            </div>
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                send()
              }
            }}
            placeholder={`Reply via ${channelMeta(convo.channel).label} (Ctrl+Enter to send)`}
            rows={2}
            maxLength={4000}
            aria-label="Reply"
            className="min-h-[44px] flex-1 resize-none"
          />
          </div>
          <Button type="submit" size="sm" disabled={!draft.trim() || replyMutation.isPending}>
            {replyMutation.isPending ? (
              <Spinner className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="sr-only">Send reply</span>
          </Button>
        </form>
      ) : thread.conversation.channel === "voice" && hasPermission("conversations.manage") ? (
        // A call cannot be replied to, but the customer can be followed up on WhatsApp, SMS or email.
        <FollowUp
          conversationId={conversationId}
          onOpenConversation={onOpenConversation}
          onCall={phone ? () => setCallOpen(true) : undefined}
          aboutTheCall={thread.messages.filter((m) => m.text).slice(-6).map((m) => m.text).join(" ")}
        />
      ) : (
        <p className="border-t border-stone-200 p-3 text-center text-xs text-stone-500">
          {thread.reply_hint ?? "You do not have permission to reply."}
        </p>
      )}

      <CallDialog
        open={callOpen}
        onOpenChange={setCallOpen}
        title={`Call ${convo.customer?.name ?? "customer"}`}
        toNumber={phone}
        submitting={callMutation.isPending}
        onSubmit={(opts) => callMutation.mutate(opts)}
      />
    </div>
  )
}
