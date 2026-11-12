"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import {
  apiAssistantChat,
  apiGetAssistantConversations,
  apiGetAssistantMessages,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Sparkles, Bot, User, Send, Plus, MessageSquare, Copy, Check, Search, ShieldCheck, RefreshCw, Terminal, FileText, Users, LifeBuoy, PanelRightOpen } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";
import { refreshAfterAssistant } from "@/lib/assistant-pages";

interface DisplayMessage {
  id: string;
  sender: "staff_user" | "ai_agent";
  direction: "inbound" | "outbound";
  text: string;
  created_at: string;
  isPending?: boolean;
}

const STARTER_PROMPTS = [
  {
    title: "Check Urgent Tickets",
    prompt: "Show me all urgent open support tickets and what customers they belong to.",
    icon: LifeBuoy,
    category: "Support Data",
  },
  {
    title: "Customer Lookup",
    prompt: "Look up recent interactions and notes for customer with high priority inquiries.",
    icon: Users,
    category: "CRM Query",
  },
  {
    title: "Draft Follow-up Response",
    prompt: "Draft a polite and empathetic follow-up message to a customer whose issue was resolved today.",
    icon: FileText,
    category: "Drafting",
  },
  {
    title: "Internal Tools & Guidance",
    prompt: "What tools can you run to assist human agents, and how do ticket escalations work?",
    icon: Terminal,
    category: "Assistance",
  },
];

export default function AssistantPage() {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const { currentTenant, hasPermission, currentUser } = useAuthStore();
  const openDrawer = useAssistantDrawerStore((state) => state.openDrawer);

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [inputMessage, setInputMessage] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  // In-flight messages to show immediately before server query refreshes
  const [inFlightMessages, setInFlightMessages] = useState<DisplayMessage[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageCounterRef = useRef(1);

  const canUseAssistant = hasPermission("assistant.use") || currentUser?.role_name === "OWNER";

  // Fetch user's conversation threads
  const conversationsQuery = useQuery({
    queryKey: ["assistant-conversations", currentTenant?.id],
    queryFn: apiGetAssistantConversations,
    enabled: !!currentTenant?.id && canUseAssistant,
  });

  // Fetch messages for active conversation
  const messagesQuery = useQuery({
    queryKey: ["assistant-messages", activeConversationId],
    queryFn: () => (activeConversationId ? apiGetAssistantMessages(activeConversationId) : Promise.resolve([])),
    enabled: !!activeConversationId && canUseAssistant,
  });

  // Chat mutation
  const chatMutation = useMutation({
    mutationFn: apiAssistantChat,
    onSuccess: (data) => {
      const newConvId = data.conversation_id;
      if (!activeConversationId) {
        setActiveConversationId(newConvId);
      }

      setInFlightMessages((prev) => [
        ...prev.filter((m) => !m.isPending),
        {
          id: `reply-${newConvId}-${data.reply_text.length}`,
          sender: "ai_agent",
          direction: "inbound",
          text: data.reply_text,
          created_at: "",
        },
      ]);

      queryClient.invalidateQueries({ queryKey: ["assistant-conversations"] });
      if (newConvId) {
        queryClient.invalidateQueries({ queryKey: ["assistant-messages", newConvId] });
      }
      refreshAfterAssistant((key) => queryClient.invalidateQueries({ queryKey: key }));
    },
    onError: (err: unknown) => {
      const axiosErr = err as AxiosError<{ detail?: string }>;
      toast.error("Assistant request failed", {
        description: getApiErrorMessage(axiosErr, "Could not complete message with AI Assistant."),
      });
      setInFlightMessages((prev) => prev.filter((m) => !m.isPending));
    },
  });

  // Combine server messages with in-flight messages for current conversation
  const combinedMessages = useMemo(() => {
    const serverMsgs: DisplayMessage[] = (messagesQuery.data || []).map((m) => ({
      id: m.id,
      sender: m.sender,
      direction: m.direction,
      text: m.text,
      created_at: m.created_at,
    }));

    if (inFlightMessages.length === 0) {
      return serverMsgs;
    }

    // Append in-flight messages if not already present by text or ID
    const serverTexts = new Set(serverMsgs.map((m) => m.text));
    const pendingOnly = inFlightMessages.filter((m) => !serverTexts.has(m.text) || m.isPending);
    return [...serverMsgs, ...pendingOnly];
  }, [messagesQuery.data, inFlightMessages]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [combinedMessages.length, chatMutation.isPending]);

  const handleStartNewChat = () => {
    setActiveConversationId(null);
    setInFlightMessages([]);
    setInputMessage("");
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleSelectConversation = (convId: string) => {
    setActiveConversationId(convId);
    setInFlightMessages([]);
  };

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || chatMutation.isPending) return;

    messageCounterRef.current += 1;
    const msgSeq = messageCounterRef.current;

    const userMsg: DisplayMessage = {
      id: `user-local-${msgSeq}`,
      sender: "staff_user",
      direction: "outbound",
      text,
      created_at: "",
    };

    const pendingAssistantMsg: DisplayMessage = {
      id: `pending-local-${msgSeq}`,
      sender: "ai_agent",
      direction: "inbound",
      text: "",
      created_at: "",
      isPending: true,
    };

    setInFlightMessages((prev) => [...prev, userMsg, pendingAssistantMsg]);
    setInputMessage("");

    chatMutation.mutate({
      conversation_id: activeConversationId || null,
      message: text,
      page: pathname,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    toast.success("Copied to clipboard");
    setTimeout(() => {
      setCopiedMessageId(null);
    }, 2000);
  };

  const conversations = conversationsQuery.data || [];
  const filteredConversations = conversations.filter((c) =>
    c.id.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="space-y-4 h-[calc(100vh-6.5rem)] flex flex-col">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-foreground flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-700 border border-stone-200">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
                </svg>
              </span>
              Ask AI
            </h1>
            <Badge variant="outline" className="text-[10px] border-stone-300 text-stone-700">
              assistant.use
            </Badge>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            General-purpose business AI & tool-calling agent — lookup customer records, tickets, drafts, or general inquiries
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => openDrawer(undefined, activeConversationId || undefined)}
            className="h-8 gap-1.5 border-stone-200 text-stone-700 hover:bg-stone-50 text-xs font-medium"
            title="Open in Right Side Panel (Split View / Drawer)"
          >
            <PanelRightOpen className="h-3.5 w-3.5 text-stone-700" />
            Dock to Side
          </Button>
          <Button
            onClick={handleStartNewChat}
            size="sm"
            className="h-8 gap-1.5 bg-primary text-white hover:bg-primary/85 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            New Thread
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              conversationsQuery.refetch();
              if (activeConversationId) messagesQuery.refetch();
            }}
            disabled={conversationsQuery.isFetching}
            className="h-8 px-2.5 text-xs text-stone-500 hover:text-stone-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${conversationsQuery.isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 min-h-0">
        {/* Left Sidebar: Thread History */}
        <Card className="md:col-span-4 lg:col-span-3.5 flex flex-col overflow-hidden border-stone-200 bg-card/60 backdrop-blur-md">
          <div className="p-3 border-b border-stone-200 flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
              <input
                type="text"
                placeholder="Search threads..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md bg-stone-100 border border-transparent focus:border-emerald-600 focus:bg-card text-stone-900 placeholder-stone-500 focus:outline-none transition-colors"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleStartNewChat}
              className="h-8 w-8 p-0 shrink-0 text-stone-600"
              title="New Thread"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1 divide-y-0">
            {conversationsQuery.isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-stone-400 gap-2">
                <Spinner className="h-4 w-4 animate-spin text-emerald-600" />
                <span className="text-[11px]">Loading threads...</span>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="py-12 text-center text-stone-400 text-xs">
                <MessageSquare className="h-6 w-6 mx-auto mb-2 opacity-40" />
                <p>No assistant threads yet.</p>
                <p className="text-[11px] text-stone-500 mt-0.5">Start a conversation anytime.</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = activeConversationId === conv.id;
                return (
                  <button
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-all flex items-start gap-2.5 ${
                      isActive
                        ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                        : "hover:bg-stone-100 text-stone-700 border border-transparent"
                    }`}
                  >
                    <MessageSquare className={`h-4 w-4 mt-0.5 shrink-0 ${isActive ? "text-emerald-700" : "text-stone-400"}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className=" font-medium text-[11px] truncate">
                          Thread #{conv.id.slice(0, 8)}
                        </span>
                        <span className="text-[10px] text-stone-400 shrink-0">
                          {formatDate(conv.created_at)}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 truncate mt-0.5">
                        {conv.title || "Assistant Conversation"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="p-2.5 border-t border-stone-200 bg-stone-50/50 text-[11px] text-stone-500 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Role: {currentUser?.role_name || "Staff"}
            </span>
            <span>{conversations.length} {conversations.length === 1 ? "thread" : "threads"}</span>
          </div>
        </Card>

        {/* Right Panel: Chat Session */}
        <Card className="md:col-span-8 lg:col-span-8.5 flex flex-col overflow-hidden border-stone-200 bg-card">
          {/* Thread Header */}
          <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between gap-3 bg-stone-50/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-600/10 text-emerald-700 border border-emerald-600/20 shrink-0">
                <Bot className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-stone-900 truncate">
                    {activeConversationId ? `Thread #${activeConversationId}` : "New Session"}
                  </span>
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] uppercase font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                    Live
                  </span>
                </div>
                <p className="text-[10px] text-stone-500 truncate">
                  Customers, tickets, agents, campaigns, and CRM — look up, add, change, or remove
                </p>
              </div>
            </div>

            {activeConversationId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleStartNewChat}
                className="h-7 text-xs text-stone-500 hover:text-stone-900 gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Reset Box
              </Button>
            )}
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {combinedMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center max-w-xl mx-auto text-center py-8">
                <div className="h-12 w-12 rounded-2xl bg-emerald-600/10 text-emerald-700 border border-emerald-600/30 flex items-center justify-center mb-4 shadow-sm">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h2 className="text-base font-semibold text-stone-900">
                  How can the assistant help you today?
                </h2>
                <p className="text-xs text-stone-500 mt-1 max-w-md">
                  This unified assistant can inspect customer records, open support tickets, draft professional responses, or answer operational questions.
                </p>

                {/* Starter Prompts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-6 w-full text-left">
                  {STARTER_PROMPTS.map((starter, idx) => {
                    const Icon = starter.icon;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(starter.prompt)}
                        className="p-3 rounded-lg border border-stone-200 bg-stone-50/50 hover:bg-stone-100 hover:border-emerald-600/40 transition-all text-left group"
                      >
                        <div className="flex items-center justify-between text-stone-400 mb-1.5">
                          <span className="text-[10px] text-emerald-700 font-medium">
                            {starter.category}
                          </span>
                          <Icon className="h-3.5 w-3.5 group-hover:text-emerald-800 transition-colors" />
                        </div>
                        <p className="text-xs font-medium text-stone-800 group-hover:text-emerald-800 transition-colors">
                          {starter.title}
                        </p>
                        <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">
                          {starter.prompt}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              combinedMessages.map((msg) => {
                const isAssistant = msg.sender === "ai_agent" || msg.direction === "inbound";
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      isAssistant ? "justify-start" : "justify-end"
                    }`}
                  >
                    {isAssistant && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 mt-0.5">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={`relative group max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                        isAssistant
                          ? "bg-stone-100/90 text-stone-900 border border-stone-200"
                          : "bg-primary text-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1 text-[10px] opacity-80">
                        <span className="font-semibold ">
                          {isAssistant ? "Assistant" : (currentUser?.full_name || "You")}
                        </span>
                        <span>{formatDate(msg.created_at)}</span>
                      </div>

                      {msg.isPending ? (
                        <div className="flex items-center gap-2 py-1 text-stone-500">
                          <Spinner className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                          <span className="text-[11px]">Thinking & querying tools...</span>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap break-words font-sans">
                          {msg.text}
                        </div>
                      )}

                      {/* Copy Action Button */}
                      {!msg.isPending && (
                        <button
                          onClick={() => handleCopyText(msg.id, msg.text)}
                          className={`absolute top-2 right-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity ${
                            isAssistant
                              ? "text-stone-400 hover:text-stone-600 hover:bg-stone-200"
                              : "text-white/70 hover:text-white hover:bg-primary/85"
                          }`}
                          title="Copy text"
                        >
                          {copiedMessageId === msg.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      )}
                    </div>

                    {!isAssistant && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-stone-200 text-stone-600 border border-stone-300 mt-0.5">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Prompt Input Form */}
          <div className="p-3 border-t border-stone-200 bg-stone-50/70">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="relative flex items-end gap-2"
            >
              <div className="flex-1 relative rounded-lg border border-stone-300 bg-card focus-within:border-emerald-600 focus-within:ring-1 focus-within:ring-emerald-600 transition-all">
                <textarea
                  ref={textareaRef}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a question or request customer lookups, tickets, drafting... (Press Enter to send)"
                  rows={2}
                  className="w-full resize-none bg-transparent px-3.5 py-2.5 text-xs text-stone-900 placeholder-stone-400 focus:outline-none"
                />
                <div className="px-3 pb-1.5 flex items-center justify-between text-[10px] text-stone-400">
                  <span>Shift + Enter for new line</span>
                  <span>{inputMessage.length} chars</span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={!inputMessage.trim() || chatMutation.isPending}
                className="h-10 px-4 rounded-lg bg-primary hover:bg-primary/85 text-white font-medium text-xs gap-1.5 shrink-0 self-start"
              >
                {chatMutation.isPending ? (
                  <Spinner className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Send</span>
                  </>
                )}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
