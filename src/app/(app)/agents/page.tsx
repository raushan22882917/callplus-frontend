"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGetAIAgents, apiCreateAIAgent } from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { SARVAM_VOICES, DEFAULT_SARVAM_LANGUAGE, DEFAULT_SARVAM_VOICE, languageLabel, spokenVoiceLabel } from "@/lib/sarvam";
import { LanguageField } from "@/components/agents/language-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusDot } from "@/components/ui/badge";
import { RECEPTIONIST_TEMPLATES, buildReceptionist, type ShopType } from "@/lib/agent-templates";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link";
import { toast } from "sonner";
import { AiWrite } from "@/components/ai/ai-write";

export default function AgentsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Create Agent form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState(DEFAULT_SARVAM_LANGUAGE);
  const [voice, setVoice] = useState(DEFAULT_SARVAM_VOICE);
  const [greeting, setGreeting] = useState("Hello, thank you for calling. How can I assist you today?");
  const [systemPrompt, setSystemPrompt] = useState(
    "You are a helpful AI assistant for this business. Be courteous, concise, and helpful. Answer customer inquiries accurately, look up account information when authorized, and smoothly route to a human agent when requested."
  );

  // Optional starter: pick a kind of shop, add a few facts, and the instructions are written for you.
  const [shopType, setShopType] = useState<ShopType | "">("");
  const [shopName, setShopName] = useState("");
  const [shopCity, setShopCity] = useState("");
  const [shopHours, setShopHours] = useState("");
  const [shopOfferings, setShopOfferings] = useState("");
  const [shopNotes, setShopNotes] = useState("");
  const template = RECEPTIONIST_TEMPLATES.find((t) => t.id === shopType);

  const fillFromTemplate = () => {
    if (!shopType) return;
    if (!shopName.trim()) {
      toast.error("Add your shop's name first.");
      return;
    }
    const built = buildReceptionist(shopType, { shopName, city: shopCity, hours: shopHours, offerings: shopOfferings, notes: shopNotes });
    setName(built.name);
    setDescription(built.description);
    setGreeting(built.greeting);
    setSystemPrompt(built.systemPrompt);
    toast.success("Instructions written. Read them and change anything you like.");
  };

  const agentsQuery = useQuery({
    queryKey: ["ai-agents", currentTenant?.id],
    queryFn: apiGetAIAgents,
    enabled: !!currentTenant?.id,
  });

  const createAgentMutation = useMutation({
    mutationFn: apiCreateAIAgent,
    onSuccess: (newAgent) => {
      toast.success("Agent created", {
        description: `${newAgent.name} (${newAgent.language})`,
      });
      queryClient.invalidateQueries({ queryKey: ["ai-agents"] });
      setIsCreateOpen(false);
      setName("");
      setDescription("");
      setSystemPrompt(
        "You are a helpful AI assistant for this business. Be courteous, concise, and helpful. Answer customer inquiries accurately, look up account information when authorized, and smoothly route to a human agent when requested."
      );
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not create the agent", {
        description: getApiErrorMessage(err, "Please check the details and try again."),
      });
    },
  });

  const handleCreateAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !systemPrompt.trim()) {
      toast.error("Agent name and system prompt are required.");
      return;
    }

    createAgentMutation.mutate({
      name: name.trim(),
      description: description.trim() || null,
      status: "active",
      language,
      voice,
      greeting,
      system_prompt: systemPrompt,
      max_call_duration_seconds: 600,
      no_response_timeout_seconds: 10,
      max_no_response_retries: 3,
    });
  };

  const agents = agentsQuery.data || [];

  const canManage = hasPermission("agents.manage");
  const newAgentButton = canManage ? (
    <Button size="sm" onClick={() => setIsCreateOpen(true)}>
      New agent
    </Button>
  ) : null;

  return (
    <div>
      <PageHeader
        title="Agents"
        count={agentsQuery.isLoading ? undefined : agents.length}
        description="The voices that answer your calls. Each one has its own language, voice and instructions."
        askAi="Help me write better instructions for my voice agents so they sound natural and keep callers happy."
        actions={newAgentButton}
      />

      {agentsQuery.isLoading ? (
        <div className="space-y-px overflow-hidden rounded-lg border border-border bg-card">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 animate-pulse border-b border-border bg-stone-50/60 last:border-b-0" />
          ))}
        </div>
      ) : agents.length === 0 ? (
        <EmptyState
          art="agents"
          title="No agents yet"
          description="Create an agent, give it a voice and some instructions, then point a phone number at it."
          action={newAgentButton}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead>Language</TableHead>
                <TableHead>Voice</TableHead>
                <TableHead>Max call</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => {
                const nearbyVoice = spokenVoiceLabel(agent.language)
                return (
                <TableRow key={agent.id} className="group relative">
                  <TableCell className="max-w-[420px]">
                    <Link href={`/agents/${agent.id}`} className="block after:absolute after:inset-0 hover:underline-offset-2">
                      <span className="block truncate text-[13.5px] font-medium">{agent.name}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] font-normal text-muted-foreground">
                        {agent.description || agent.system_prompt}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="text-stone-800">
                    <span className="block">{languageLabel(agent.language)}</span>
                    {nearbyVoice ? (
                      <span className="mt-0.5 block text-[12px] leading-4 text-muted-foreground">
                        Said with the {nearbyVoice} voice
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="capitalize text-stone-600">{agent.voice || "Priya"}</TableCell>
                  <TableCell className="tabular-nums text-stone-600">{Math.round(agent.max_call_duration_seconds / 60)} min</TableCell>
                  <TableCell>
                    <StatusDot status={agent.status} />
                  </TableCell>
                </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Build Agent Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-xl">
          <form onSubmit={handleCreateAgent}>
            <DialogHeader>
              <DialogTitle>New agent</DialogTitle>
              <DialogDescription>Pick a language and voice, then tell it how to behave. You can change all of this later.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3 max-h-[70vh] overflow-y-auto pr-1">
              <div className="space-y-3 rounded-lg border border-border bg-stone-50/70 p-3">
                <div className="space-y-1.5">
                  <Label htmlFor="shop-type">Start from a shop template (optional)</Label>
                  <select
                    id="shop-type"
                    value={shopType}
                    onChange={(e) => setShopType(e.target.value as ShopType | "")}
                    className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-[13px] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                  >
                    <option value="">No template, I will write it myself</option>
                    {RECEPTIONIST_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                {template ? (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="shop-name">Shop name</Label>
                        <Input id="shop-name" value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="e.g. Apna Salon" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="shop-city">City (optional)</Label>
                        <Input id="shop-city" value={shopCity} onChange={(e) => setShopCity(e.target.value)} placeholder="e.g. Jaipur" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="shop-hours">Opening hours</Label>
                      <Input id="shop-hours" value={shopHours} onChange={(e) => setShopHours(e.target.value)} placeholder="e.g. 10am to 8pm, every day" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="shop-offerings">{template.offeringsLabel}</Label>
                      <textarea
                        id="shop-offerings"
                        rows={3}
                        value={shopOfferings}
                        onChange={(e) => setShopOfferings(e.target.value)}
                        placeholder={template.offeringsHint}
                        className="w-full rounded-md border border-input bg-card p-2.5 text-[13px] leading-relaxed focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="shop-notes">Anything else to know (optional)</Label>
                      <Input id="shop-notes" value={shopNotes} onChange={(e) => setShopNotes(e.target.value)} placeholder="Address, parking, offers, policies" />
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={fillFromTemplate}>
                      Write the instructions for me
                    </Button>
                  </>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input
                  placeholder="e.g. Billing Assistant"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <LanguageField id="new-agent-language" value={language} onChange={setLanguage} />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Voice</Label>
                  <select
                    value={voice}
                    onChange={(e) => setVoice(e.target.value)}
                    className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-[13px] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                  >
                    {SARVAM_VOICES.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Description (optional)</Label>
                  <Input
                    placeholder="What this agent is for"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                   
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2"><Label>Opening line</Label><AiWrite kind="greeting" value={greeting} onApply={setGreeting} context={{ "Agent name": name, About: description, Shop: shopName, City: shopCity, Language: language }} /></div>
                <Input
                  placeholder="What the agent says when the caller picks up"
                  value={greeting}
                  onChange={(e) => setGreeting(e.target.value)}
                 
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2"><Label>Instructions</Label><AiWrite kind="agent_instructions" value={systemPrompt} onApply={setSystemPrompt} context={{ "Kind of business": template?.label ?? "", Shop: shopName, City: shopCity, "Opening hours": shopHours, "Services and prices": shopOfferings, Notes: shopNotes, "Agent name": name, About: description }} /></div>
                <textarea
                  rows={template ? 10 : 4}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  className="w-full rounded-md border border-input bg-card p-2.5 text-[13px] leading-relaxed focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                  required
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createAgentMutation.isPending}
              >
                {createAgentMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create agent"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
