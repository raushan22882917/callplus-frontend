"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetAIAgent,
  apiUpdateAIAgent,
  apiGetAIAgentTools,
  apiUpsertAIAgentTool,
  apiGetAgentFlow,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { AIAgent } from "@/lib/types/api";
import { formatDate } from "@/lib/utils";
import { DEFAULT_SARVAM_LANGUAGE, DEFAULT_SARVAM_VOICE } from "@/lib/sarvam";

import { LanguageField } from "@/components/agents/language-field";
import { SpeechProviderFields } from "@/components/agents/speech-providers";
import { AgentKnowledgeTab } from "@/components/agents/agent-knowledge-tab";
import { toolIsOn } from "@/components/agents/agent-tools";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Sparkles, Save, PhoneForwarded, Ticket, CreditCard, Workflow, Heart } from "lucide-react"
import Link from "next/link"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { AiWrite } from "@/components/ai/ai-write";

export default function AgentDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const agentId = params.id as string;
  const { hasPermission } = useAuthStore();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "active" | "disabled">("active");
  const [language, setLanguage] = useState(DEFAULT_SARVAM_LANGUAGE);
  const [voice, setVoice] = useState(DEFAULT_SARVAM_VOICE);
  const [greeting, setGreeting] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [maxCallDuration, setMaxCallDuration] = useState(600);
  const [noResponseTimeout, setNoResponseTimeout] = useState(10);
  const [maxRetries, setMaxRetries] = useState(3);

  const agentQuery = useQuery({
    queryKey: ["ai-agent", agentId],
    queryFn: async () => {
      const data = await apiGetAIAgent(agentId);
      setName(data.name);
      setDescription(data.description || "");
      setStatus(data.status);
      setLanguage(data.language);
      // Every agent hears and speaks with CallPlus's Sarvam. One saved with another provider opens on a
      // Sarvam voice and is saved back as Sarvam.
      const otherSpeaker = !!data.tts_provider && data.tts_provider !== "sarvam";
      setVoice(otherSpeaker || !data.voice ? DEFAULT_SARVAM_VOICE : data.voice);
      setGreeting(data.greeting || "");
      setSystemPrompt(data.system_prompt);
      setMaxCallDuration(data.max_call_duration_seconds);
      setNoResponseTimeout(data.no_response_timeout_seconds);
      setMaxRetries(data.max_no_response_retries);
      return data;
    },
    enabled: !!agentId,
  });

  const toolsQuery = useQuery({
    queryKey: ["ai-agent-tools", agentId],
    queryFn: () => apiGetAIAgentTools(agentId),
    enabled: !!agentId,
  });

  // A published flow writes the agent's instructions (each save recompiles them), so the prompt box
  // must not be edited or saved from here: that would overwrite the flow on the next call.
  const flowQuery = useQuery({
    queryKey: ["ai-agent-flow", agentId],
    queryFn: () => apiGetAgentFlow(agentId),
    enabled: !!agentId,
  });
  const flowLive = !!flowQuery.data?.published && flowQuery.data.nodes.length > 0;

  const updateAgentMutation = useMutation({
    mutationFn: (data: Partial<AIAgent>) => apiUpdateAIAgent(agentId, data),
    onSuccess: (updated) => {
      toast.success("Agent parameters saved");
      queryClient.setQueryData(["ai-agent", agentId], updated);
      queryClient.invalidateQueries({ queryKey: ["ai-agents"] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to update agent", {
        description: getApiErrorMessage(err, "Please check the details and try again."),
      });
    },
  });

  const upsertToolMutation = useMutation({
    mutationFn: (data: { tool_name: string; enabled: boolean; configuration?: Record<string, unknown> }) =>
      apiUpsertAIAgentTool(agentId, data),
    onSuccess: (tool) => {
      toast.success(`Tool ${tool.tool_name} updated`);
      queryClient.invalidateQueries({ queryKey: ["ai-agent-tools", agentId] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to toggle tool", {
        description: getApiErrorMessage(err, "Something went wrong. Please try again."),
      });
    },
  });

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    updateAgentMutation.mutate({
      name,
      description: description || null,
      status,
      language,
      voice,
      stt_provider: "sarvam",
      tts_provider: "sarvam",
      greeting: greeting || null,
      ...(flowLive ? {} : { system_prompt: systemPrompt }),
      max_call_duration_seconds: Number(maxCallDuration),
      no_response_timeout_seconds: Number(noResponseTimeout),
      max_no_response_retries: Number(maxRetries),
    });
  };

  const tools = toolsQuery.data || [];
  const transferTool = tools.find((t) => t.tool_name === "transfer_call");
  const ticketTool = tools.find((t) => t.tool_name === "create_ticket");
  const paymentTool = tools.find((t) => t.tool_name === "create_payment_link");
  // With no tool rows the agent runs on its default tools, so those read as on.
  const transferOn = toolIsOn(tools, "transfer_call");
  const ticketOn = toolIsOn(tools, "create_ticket");
  const rememberTool = tools.find((t) => t.tool_name === "remember_preference");
  const rememberOn = toolIsOn(tools, "remember_preference");
  const paymentOn = toolIsOn(tools, "create_payment_link");

  const agent = agentQuery.data;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="h-8 w-8 p-0 text-stone-500 hover:text-stone-900 "
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-stone-900">
                {agent?.name || "Agent Configuration"}
              </h1>
              {agent && <StatusBadge status={agent.status} />}
            </div>
            <p className="text-xs font-mono text-stone-500">
              Agent ID: #{agentId.slice(0, 8)} • Deployed {agent ? formatDate(agent.created_at) : ""}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          onClick={handleSaveGeneral}
          disabled={updateAgentMutation.isPending}
          className="bg-primary hover:bg-primary/85 text-white text-xs"
        >
          {updateAgentMutation.isPending ? (
            <>
              <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save Configuration
            </>
          )}
        </Button>
      </div>

      {agentQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full bg-stone-200" />
          <Skeleton className="h-96 w-full bg-stone-200" />
        </div>
      ) : !agent ? (
        <Card className="border-stone-200 bg-card p-8 text-center text-stone-500">
          Agent not found or access restricted.
        </Card>
      ) : (
        <Tabs defaultValue="prompt" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-stone-100 border border-stone-200 sm:w-[28rem]">
            <TabsTrigger value="prompt" className="text-xs data-[state=active]:bg-card data-[state=active]:text-stone-900 data-[state=active]:shadow-2xs">
              Prompt & Voice
            </TabsTrigger>
            <TabsTrigger value="tools" className="text-xs data-[state=active]:bg-card data-[state=active]:text-stone-900 data-[state=active]:shadow-2xs">
              Tools & Functions
            </TabsTrigger>
            <TabsTrigger value="knowledge" className="text-xs data-[state=active]:bg-card data-[state=active]:text-stone-900 data-[state=active]:shadow-2xs">
              Knowledge Base
            </TabsTrigger>
          </TabsList>

          {/* Prompt & Voice Tab */}
          <TabsContent value="prompt" className="mt-4 space-y-6">
            <form onSubmit={handleSaveGeneral} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Left: General Settings */}
                <Card className="border-stone-200 bg-card lg:col-span-1">
                  <CardHeader className="pb-3 border-b border-stone-200">
                    <CardTitle className="text-sm font-semibold text-stone-900">
                      Voice Persona
                    </CardTitle>
                    <CardDescription className="text-xs text-stone-500">
                      Speech characteristics and operational limits
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4 text-xs">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-stone-700">Display Name</Label>
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="text-xs"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs text-stone-700">Lifecycle Status</Label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as Parameters<typeof setStatus>[0])}
                        className="w-full h-8 rounded-md border border-stone-200 bg-card px-2.5 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none capitalize"
                      >
                        <option value="active">Active (Serving calls)</option>
                        <option value="draft">Draft</option>
                        <option value="disabled">Disabled</option>
                      </select>
                    </div>

                    <LanguageField
                      id="agent-language"
                      label="Language"
                      labelClassName="text-xs text-stone-700"
                      value={language}
                      onChange={setLanguage}
                      className="h-8 border-stone-200 text-xs"
                    />

                    <SpeechProviderFields
                      voice={voice}
                      onVoice={setVoice}
                      language={language}
                      onLanguage={setLanguage}
                    />

                    <div className="space-y-1.5">
                      <Label className="text-xs text-stone-700">Max Duration (Seconds)</Label>
                      <Input
                        type="number"
                        value={maxCallDuration}
                        onChange={(e) => setMaxCallDuration(Number(e.target.value))}
                        className="font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs text-stone-700">Silence Timeout (Seconds)</Label>
                      <Input
                        type="number"
                        value={noResponseTimeout}
                        onChange={(e) => setNoResponseTimeout(Number(e.target.value))}
                        className="font-mono text-xs"
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Right: System Prompt & Greeting */}
                <Card className="border-stone-200 bg-card lg:col-span-2 flex flex-col">
                  <CardHeader className="pb-3 border-b border-stone-200">
                    <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-emerald-700" />
                      Conversational Intelligence Prompt
                    </CardTitle>
                    <CardDescription className="text-xs text-stone-500">
                      System instructions defining domain context, tone, and reasoning constraints
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4 flex-1 flex flex-col">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2"><Label className="text-xs text-stone-700">First Greeting Line</Label><AiWrite kind="greeting" value={greeting} onApply={setGreeting} context={{ "Agent name": name, About: description, Language: language }} /></div>
                      <Input
                        value={greeting}
                        onChange={(e) => setGreeting(e.target.value)}
                        placeholder="Hello, thanks for calling..."
                        className="text-xs"
                      />
                    </div>

                    {flowLive && (
                      <div role="status" className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900">
                        <Workflow className="mt-0.5 h-4 w-4 shrink-0" />
                        <p className="leading-relaxed">
                          Calls follow the flow you published in Flow Studio. The instructions below were written from it, so edit
                          the steps there, not here.{" "}
                          <Link href={`/calls/flow/${agentId}`} className="font-medium underline underline-offset-2">
                            Open Flow Studio
                          </Link>
                        </p>
                      </div>
                    )}
                    <div className="space-y-1.5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2"><Label className="text-xs text-stone-700">System Instruction Prompt *</Label>{!flowLive && <AiWrite kind="agent_instructions" value={systemPrompt} onApply={setSystemPrompt} context={{ "Agent name": name, About: description, Language: language }} />}</div>
                      <textarea
                        value={systemPrompt}
                        onChange={(e) => setSystemPrompt(e.target.value)}
                        rows={16}
                        readOnly={flowLive}
                        className="w-full flex-1 rounded-md border border-stone-200 bg-stone-50 p-3 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none font-mono leading-relaxed resize-y"
                        required
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </form>
          </TabsContent>

          {/* Tools & Telephony Capabilities Tab */}
          <TabsContent value="tools" className="mt-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Transfer Call Tool */}
              <Card className="border-stone-200 bg-card flex flex-col justify-between p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-700">
                      <PhoneForwarded className="h-5 w-5" />
                      <span className="text-sm font-semibold text-stone-900">
                        Transfer Call
                      </span>
                    </div>
                    <Switch
                      checked={transferOn}
                      onCheckedChange={(enabled) =>
                        upsertToolMutation.mutate({
                          tool_name: "transfer_call",
                          enabled,
                          configuration: transferTool?.configuration || {},
                        })
                      }
                    />
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Initiates transfers to human agents on voice calls, and automatically files an urgent escalation Ticket for WhatsApp conversations when a customer requests a human.
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-200 font-mono text-[11px] text-stone-500">
                  Function: <code className="text-stone-800">transfer_call()</code>
                </div>
              </Card>

              {/* Create Ticket Tool */}
              <Card className="border-stone-200 bg-card flex flex-col justify-between p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-amber-600">
                      <Ticket className="h-5 w-5" />
                      <span className="text-sm font-semibold text-stone-900">
                        Create Ticket
                      </span>
                    </div>
                    <Switch
                      checked={ticketOn}
                      onCheckedChange={(enabled) =>
                        upsertToolMutation.mutate({
                          tool_name: "create_ticket",
                          enabled,
                          configuration: ticketTool?.configuration || {},
                        })
                      }
                    />
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Enables the AI to automatically file an incident or customer service ticket directly into the queue during the phone session.
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-200 font-mono text-[11px] text-stone-500">
                  Function: <code className="text-stone-800">create_ticket()</code>
                </div>
              </Card>

              {/* Remember Customer Preferences Tool */}
              <Card className="border-stone-200 bg-card flex flex-col justify-between p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-rose-600">
                      <Heart className="h-5 w-5" />
                      <span className="text-sm font-semibold text-stone-900">
                        Remember Preferences
                      </span>
                    </div>
                    <Switch
                      checked={rememberOn}
                      onCheckedChange={(enabled) =>
                        upsertToolMutation.mutate({
                          tool_name: "remember_preference",
                          enabled,
                          configuration: rememberTool?.configuration || {},
                        })
                      }
                    />
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Lets the AI save lasting things callers say about themselves, such as a preferred time or language, and use them to personalise the next call.
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-200 font-mono text-[11px] text-stone-500">
                  Function: <code className="text-stone-800">remember_preference()</code>
                </div>
              </Card>

              {/* Create Payment Link Tool */}
              <Card className="border-stone-200 bg-card flex flex-col justify-between p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-600">
                      <CreditCard className="h-5 w-5" />
                      <span className="text-sm font-semibold text-stone-900">
                        Payment Link
                      </span>
                    </div>
                    <Switch
                      checked={paymentOn}
                      onCheckedChange={(enabled) =>
                        upsertToolMutation.mutate({
                          tool_name: "create_payment_link",
                          enabled,
                          configuration: paymentTool?.configuration || {},
                        })
                      }
                    />
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Empowers the AI to generate on-the-fly checkout links for invoices, reservations, or subscriptions and send them to the caller on WhatsApp or email.
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-200 font-mono text-[11px] text-stone-500">
                  Function: <code className="text-stone-800">create_payment_link()</code>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Knowledge base tab */}
          <TabsContent value="knowledge" className="mt-4">
            <AgentKnowledgeTab
              tools={tools}
              toolsLoaded={toolsQuery.isSuccess}
              saving={upsertToolMutation.isPending}
              onToggle={(enabled) => upsertToolMutation.mutate({ tool_name: "search_knowledge_base", enabled })}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
