"use client"

import React, { useState, useRef, useEffect, useMemo } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { getApiErrorMessage } from "@/lib/api/client"
import dynamic from "next/dynamic"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { AxiosError } from "axios"
import {
  apiAssistantChat,
  apiGetAssistantConversations,
  apiGetAssistantMessages,
} from "@/lib/api/endpoints"
import { useAuthStore } from "@/lib/stores/auth-store"
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store"
import { askForPage, refreshAfterAssistant } from "@/lib/assistant-pages"
import { formatDate } from "@/lib/utils"
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { History, Columns2, Maximize2, X, Plus, Copy, Check, MessageSquare } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
const MarkdownRenderer = dynamic(() => import("@/components/ui/markdown-renderer").then((m) => m.MarkdownRenderer))

interface DisplayMessage {
  id: string
  sender: "staff_user" | "ai_agent"
  direction: "inbound" | "outbound"
  text: string
  created_at: string
  isPending?: boolean
}

function AssistantReply({ text }: { text: string }) {
  const needsKey = text.includes("Connect your Sarvam key")
  return (
    <>
      <MarkdownRenderer content={text} />
      {needsKey ? (
        <Link href="/integrations" className="mt-2 inline-flex text-[12px] font-medium text-[var(--link)] hover:underline">
          Open Integrations
        </Link>
      ) : null}
    </>
  )
}

const QUICK_SUGGESTIONS = [
  {
    label: "Check urgent tickets",
    prompt: "Show me all urgent open support tickets and what customers they belong to.",
  },
  {
    label: "Customer lookup",
    prompt: "Look up recent interactions and notes for customer with high priority inquiries.",
  },
  {
    label: "Draft follow-up",
    prompt: "Draft a polite and empathetic follow-up message to a customer whose issue was resolved today.",
  },
  {
    label: "SOP & escalation help",
    prompt: "What tools can you run to assist human agents, and how do ticket escalations work?",
  },
]

export function AssistantDrawer() {
  const queryClient = useQueryClient()
  const pathname = usePathname()
  const { currentTenant, hasPermission, currentUser } = useAuthStore()
  const {
    isOpen,
    isDocked,
    showPromoCard,
    closeDrawer,
    openDrawer,
    toggleDrawer,
    toggleDocked,
    setDocked,
    setShowPromoCard,
    activeConversationId,
    setActiveConversationId,
    initialPrompt,
    clearInitialPrompt,
  } = useAssistantDrawerStore()

  const [inputMessage, setInputMessage] = useState("")
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const [inFlightMessages, setInFlightMessages] = useState<DisplayMessage[]>([])

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const messageCounterRef = useRef(1)

  const canUseAssistant =
    hasPermission("assistant.use") || currentUser?.role_name === "OWNER"

  // User display info
  const fullName = currentUser?.full_name || "Raushan"
  const firstName = fullName.split(" ")[0] || "there"
  const userInitials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "RK"

  // Global hotkey: Cmd+J or Ctrl+J to toggle assistant
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault()
        if (isOpen) toggleDrawer()
        else openDrawer(askForPage(pathname))
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, openDrawer, pathname, toggleDrawer])

  // If initialPrompt was provided when opening the drawer
  useEffect(() => {
    if (isOpen && initialPrompt) {
      setInputMessage(initialPrompt)
      clearInitialPrompt()
      setTimeout(() => {
        inputRef.current?.focus()
      }, 100)
    }
  }, [isOpen, initialPrompt, clearInitialPrompt])

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus()
      }, 200)
    }
  }, [isOpen])

  // Fetch threads
  const conversationsQuery = useQuery({
    queryKey: ["assistant-conversations", currentTenant?.id],
    queryFn: apiGetAssistantConversations,
    enabled: isOpen && !!currentTenant?.id && canUseAssistant,
  })

  // Fetch active conversation messages
  const messagesQuery = useQuery({
    queryKey: ["assistant-messages", activeConversationId],
    queryFn: () =>
      activeConversationId
        ? apiGetAssistantMessages(activeConversationId)
        : Promise.resolve([]),
    enabled: isOpen && !!activeConversationId && canUseAssistant,
  })

  // Chat mutation
  const chatMutation = useMutation({
    mutationFn: apiAssistantChat,
    onSuccess: (data) => {
      const newConvId = data.conversation_id
      if (!activeConversationId) {
        setActiveConversationId(newConvId)
      }

      setInFlightMessages((prev) => [
        ...prev.filter((m) => !m.isPending),
        {
          id: `reply-${newConvId}-${data.reply_text.length}`,
          sender: "ai_agent",
          direction: "inbound",
          text: data.reply_text,
          created_at: new Date().toISOString(),
        },
      ])

      queryClient.invalidateQueries({ queryKey: ["assistant-conversations"] })
      if (newConvId) {
        queryClient.invalidateQueries({
          queryKey: ["assistant-messages", newConvId],
        })
      }
      refreshAfterAssistant((key) => queryClient.invalidateQueries({ queryKey: key }))
    },
    onError: (err: unknown) => {
      const axiosErr = err as AxiosError<{ detail?: string }>
      toast.error("Assistant request failed", {
        description:
          getApiErrorMessage(axiosErr, "Could not complete message with AI Assistant."),
      })
      setInFlightMessages((prev) => prev.filter((m) => !m.isPending))
    },
  })

  // Combine server messages with in-flight messages
  const combinedMessages = useMemo(() => {
    const serverMsgs: DisplayMessage[] = (messagesQuery.data || []).map((m) => ({
      id: m.id,
      sender: m.sender,
      direction: m.direction,
      text: m.text,
      created_at: m.created_at,
    }))

    if (inFlightMessages.length === 0) {
      return serverMsgs
    }

    const serverTexts = new Set(serverMsgs.map((m) => m.text))
    const pendingOnly = inFlightMessages.filter(
      (m) => !serverTexts.has(m.text) || m.isPending
    )
    return [...serverMsgs, ...pendingOnly]
  }, [messagesQuery.data, inFlightMessages])

  // Scroll to bottom when messages update
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [isOpen, combinedMessages.length, chatMutation.isPending])

  const handleStartNewChat = () => {
    setActiveConversationId(null)
    setInFlightMessages([])
    setInputMessage("")
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  const handleSelectConversation = (convId: string) => {
    setActiveConversationId(convId)
    setInFlightMessages([])
  }

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim()
    if (!text || chatMutation.isPending) return

    messageCounterRef.current += 1
    const msgSeq = messageCounterRef.current

    const userMsg: DisplayMessage = {
      id: `user-local-${msgSeq}`,
      sender: "staff_user",
      direction: "outbound",
      text,
      created_at: new Date().toISOString(),
    }

    const pendingAssistantMsg: DisplayMessage = {
      id: `pending-local-${msgSeq}`,
      sender: "ai_agent",
      direction: "inbound",
      text: "",
      created_at: new Date().toISOString(),
      isPending: true,
    }

    setInFlightMessages((prev) => [...prev, userMsg, pendingAssistantMsg])
    setInputMessage("")

    chatMutation.mutate({
      conversation_id: activeConversationId || null,
      message: text,
      page: pathname,
    })
  }

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedMessageId(id)
    toast.success("Copied to clipboard")
    setTimeout(() => {
      setCopiedMessageId(null)
    }, 2000)
  }

  const conversations = conversationsQuery.data || []
  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId
  )

  const isChatEmpty = combinedMessages.length === 0

  // The inner content of the Ask AI panel
  const panelContent = (
    <div className="flex flex-col h-full bg-card text-stone-900 font-sans select-text">
      {/* Header — clean, minimal, matching GoHighLevel */}
      <div className="h-12 border-b border-border px-4 flex items-center justify-between shrink-0 bg-card">
        {/* Left: Sparkle icon + "Ask AI" */}
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-stone-700 "
            viewBox="0 0 24 24"
          >
            <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
          </svg>
          <span className="text-sm font-semibold text-stone-900 tracking-tight">
            Ask AI
          </span>
        </div>

        {/* Right Action Icons */}
        <div className="flex items-center gap-1">
          {/* History / Thread Switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-md hover:bg-stone-100 transition-colors"
                title="Conversation History"
              >
                <History className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-64 max-h-80 overflow-y-auto border-stone-200 bg-card shadow-xl text-xs rounded-lg p-1"
            >
              <DropdownMenuLabel className="text-[11px] font-mono text-stone-400 flex items-center justify-between px-2 py-1.5">
                <span>Recent Threads</span>
                <span className="text-[10px]">{conversations.length} total</span>
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={handleStartNewChat}
                className="gap-2 text-stone-700 font-semibold cursor-pointer rounded-lg"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Start New Thread</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-stone-100" />
              {conversations.length === 0 ? (
                <div className="px-3 py-4 text-center text-stone-400 text-[11px]">
                  No past conversations
                </div>
              ) : (
                conversations.map((conv) => (
                  <DropdownMenuItem
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv.id)}
                    className={`gap-2 cursor-pointer rounded-lg text-xs py-2 ${
                      activeConversationId === conv.id
                        ? "bg-stone-100 text-stone-700 font-medium"
                        : "text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-mono text-[11px]">
                        Thread #{conv.id.slice(0, 8)}
                      </p>
                      <p className="truncate text-[10px] text-stone-400">
                        {formatDate(conv.created_at)}
                      </p>
                    </div>
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Initials Avatar Circle (e.g. "RK") */}
          <div
            className="h-6 w-6 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center text-[10px] font-semibold border border-rose-200/60 select-none ml-0.5"
            title={fullName}
          >
            {userInitials}
          </div>

          {/* Split View / Dock next to page toggle */}
          <button
            type="button"
            onClick={toggleDocked}
            className={`p-1.5 rounded-md transition-colors ml-0.5 ${
              isDocked
                ? "text-stone-700 bg-stone-100"
                : "text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            }`}
            title={isDocked ? "Turn off split view (overlay mode)" : "Turn on split view (dock side by side)"}
          >
            <Columns2 className="h-3.5 w-3.5" />
          </button>

          {/* Popout / Full page link */}
          <Link
            href="/assistant"
            onClick={() => closeDrawer()}
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-md hover:bg-stone-100 transition-colors"
            title="Open in full page"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Link>

          {/* Close X */}
          <button
            type="button"
            onClick={() => closeDrawer()}
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-md hover:bg-stone-100 transition-colors"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Drawer Body */}
      <div className="flex-1 flex flex-col overflow-y-auto min-h-0 bg-card">
        {/* Feature Promo Card: "Work side by side" (Shown when enabled, matching GoHighLevel) */}
        {showPromoCard && isChatEmpty && (
          <div className="mx-4 mt-3 mb-1 p-3.5 rounded-lg border border-border bg-stone-50 relative">
            {/* Illustrated Mini Mockup Graphic */}
            <div className="flex items-center gap-2 p-2 bg-card rounded-lg border border-border mb-3 shadow-3xs">
              <div className="flex-1 space-y-1.5 py-1 px-1">
                <div className="h-1.5 w-3/4 bg-stone-200 rounded-full" />
                <div className="h-1.5 w-full bg-stone-100 rounded-full" />
                <div className="h-1.5 w-1/2 bg-stone-100 rounded-full" />
              </div>
              <div className="w-16 h-10 bg-primary rounded-md flex items-center justify-center shrink-0">
                <div className="w-2 h-2 rounded-full bg-stone-500 animate-pulse" />
              </div>
            </div>

            <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase rounded bg-stone-200 text-stone-700 font-mono">
              NEW
            </span>

            <h3 className="text-xs font-semibold text-stone-900 mt-1.5">
              Work side by side
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
              Dock Ask AI next to your page instead of over it, so what you are looking at stays on screen while you ask.
            </p>

            {/* Bottom Actions Row: dots & buttons */}
            <div className="flex items-center justify-between mt-3 pt-1">
              <div className="flex items-center gap-1 text-[10px] text-stone-400">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                <span className="h-1.5 w-1.5 rounded-full bg-stone-300" />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowPromoCard(false)}
                  className="text-xs text-stone-500 hover:text-stone-800 px-2 py-1 font-medium transition-colors"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDocked(true)
                    setShowPromoCard(false)
                  }}
                  className="text-xs bg-primary hover:bg-black text-white px-2.5 py-1 rounded-md font-medium transition-all"
                >
                  Turn on split view
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Center / Chat Area */}
        {isChatEmpty ? (
          <div className="flex-1 flex flex-col justify-center items-center px-4 py-8 text-center max-w-lg mx-auto w-full my-auto">
            {/* Greeting: "What's on your mind, Raushan?" */}
            <h2 className="text-2xl sm:text-[26px] font-normal tracking-tight text-stone-900 mb-6 select-none">
              What&apos;s on your mind, {firstName}?
            </h2>

            {/* Floating Capsule Input Bar (matching screenshot) */}
            <div className="w-full max-w-md">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleSendMessage()
                }}
                className="w-full rounded-full border border-stone-200 bg-card shadow-sm hover:shadow-md focus-within:shadow-md focus-within:border-stone-300 pl-2 pr-1.5 py-1.5 flex items-center gap-2 transition-all"
              >
                {/* Plus button */}
                <button
                  type="button"
                  onClick={handleStartNewChat}
                  className="h-7 w-7 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 flex items-center justify-center transition-colors shrink-0"
                  title="New conversation"
                >
                  <Plus className="h-4 w-4" />
                </button>

                {/* Input */}
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ask anything..."
                  className="flex-1 bg-transparent border-0 outline-none text-xs text-stone-900 placeholder:text-stone-400 px-1 py-1"
                />

                {/* Submit */}
                <button
                  type="submit"
                  disabled={!inputMessage.trim() || chatMutation.isPending}
                  className="h-7 w-7 rounded-full bg-primary hover:bg-black text-white flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                  title="Send message"
                >
                  {chatMutation.isPending ? (
                    <Spinner className="h-3 w-3 animate-spin" />
                  ) : (
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
                    </svg>
                  )}
                </button>
              </form>

              {/* Quick Suggestions Chips */}
              <div className="flex flex-wrap justify-center gap-1.5 mt-4">
                <button
                  type="button"
                  onClick={() => handleSendMessage(askForPage(pathname))}
                  className="text-[11px] text-stone-900 bg-stone-100 hover:bg-stone-200 border border-border rounded-full px-3 py-1 transition-colors"
                >
                  Help with this page
                </button>
                {QUICK_SUGGESTIONS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(item.prompt)}
                    className="text-[11px] text-stone-600 bg-stone-50 hover:bg-stone-100 border border-border rounded-full px-3 py-1 transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Active Chat Thread View */
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {combinedMessages.map((msg) => {
              const isAssistant = msg.sender === "ai_agent"
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${
                    isAssistant ? "justify-start" : "justify-end"
                  }`}
                >
                  {isAssistant && (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-700 border border-stone-200 mt-0.5">
                      <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
                        <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
                      </svg>
                    </div>
                  )}

                  <div
                    className={`relative group max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isAssistant
                        ? "bg-stone-100 text-stone-900 border border-stone-200/70"
                        : "bg-primary text-white "
                    }`}
                  >
                    {msg.isPending ? (
                      <div className="flex items-center gap-2 py-1 text-stone-500">
                        <Spinner className="h-3 w-3 animate-spin text-stone-700" />
                        <span className="text-[11px] font-mono">
                          Thinking & looking up tools...
                        </span>
                      </div>
                    ) : isAssistant ? (
                      <AssistantReply text={msg.text} />
                    ) : (
                      <div className="whitespace-pre-wrap break-words font-sans">
                        {msg.text}
                      </div>
                    )}

                    {/* Copy action */}
                    {!msg.isPending && (
                      <button
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className={`absolute top-2 right-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity ${
                          isAssistant
                            ? "text-stone-400 hover:text-stone-600 hover:bg-stone-200/60"
                            : "text-stone-400 hover:text-white hover:bg-primary/85"
                        }`}
                        title="Copy text"
                      >
                        {copiedMessageId === msg.id ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    )}
                  </div>

                  {!isAssistant && (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-700 border border-rose-200/60 text-[10px] font-semibold mt-0.5">
                      {userInitials}
                    </div>
                  )}
                </div>
              )
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Sticky Bottom Input Bar (when chat has messages) */}
      {!isChatEmpty && (
        <div className="p-3 border-t border-border bg-card shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSendMessage()
            }}
            className="w-full rounded-full border border-stone-200 bg-card shadow-sm hover:shadow-md focus-within:shadow-md focus-within:border-stone-300 pl-2 pr-1.5 py-1.5 flex items-center gap-2 transition-all"
          >
            <button
              type="button"
              onClick={handleStartNewChat}
              className="h-7 w-7 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 flex items-center justify-center transition-colors shrink-0"
              title="Start new thread"
            >
              <Plus className="h-4 w-4" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask anything..."
              className="flex-1 bg-transparent border-0 outline-none text-xs text-stone-900 placeholder:text-stone-400 px-1 py-1"
            />

            <button
              type="submit"
              disabled={!inputMessage.trim() || chatMutation.isPending}
              className="h-7 w-7 rounded-full bg-primary hover:bg-black text-white flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
              title="Send message"
            >
              {chatMutation.isPending ? (
                <Spinner className="h-3 w-3 animate-spin" />
              ) : (
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
                </svg>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  )

  if (!isOpen) return null

  // If in Split View / Docked mode, render as a clean docked panel next to the page without a backdrop!
  if (isDocked) {
    return (
      <aside className="fixed right-0 top-0 bottom-0 z-40 flex w-full flex-col border-l border-border bg-card shadow-xl transition-all duration-300 ease-in-out sm:w-[400px]">
        {panelContent}
      </aside>
    )
  }

  // Otherwise, render as a slide-over Sheet drawer with a soft backdrop
  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && closeDrawer()}>
      <SheetContent
        side="right"
        hideCloseButton
        overlayClassName="bg-black/35 backdrop-blur-none"
        className="z-50 flex h-full w-full max-w-[400px] flex-col border-l border-border bg-card p-0 shadow-[-16px_0_40px_rgba(0,0,0,0.35)] sm:max-w-[400px] md:max-w-[400px] lg:max-w-[400px] xl:max-w-[400px]"
      >
        <SheetTitle className="sr-only">Ask AI Side Panel</SheetTitle>
        <SheetDescription className="sr-only">
          Ask AI to look up, add, change, or remove records on the current page
        </SheetDescription>
        {panelContent}
      </SheetContent>
    </Sheet>
  )
}
