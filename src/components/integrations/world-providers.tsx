"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mic, Brain } from "lucide-react";
import { IntegrationCard } from "@/components/integrations/hub/integration-card";
import type { HealthResult } from "@/lib/api/connection-health";
import type { HubStatus } from "@/lib/integrations-hub";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import {
  apiConnectDeepgram,
  apiConnectLlm,
  apiDeleteIntegration,
  apiGetProviders,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModeSwitch } from "@/components/integrations/mode-switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Which = "deepgram" | "llm" | null;

/**
 * Bring-your-own providers beside Sarvam: Deepgram (hears callers) and any OpenAI-compatible model (writes the
 * replies). The workspace pays those providers directly, with its own keys. Agents always speak with Sarvam.
 */
export function WorldProviders({ only, statusOf: hubStatusOf, verificationOf }: { only?: Exclude<Which, null>; statusOf?: (id: string) => HubStatus; verificationOf?: (id: string) => HealthResult | undefined } = {}) {
  const queryClient = useQueryClient();
  const { currentTenant } = useAuthStore();
  const [open, setOpen] = useState<Which>(null);
  const [key, setKey] = useState("");
  const [preset, setPreset] = useState("openai");
  const [llmModel, setLlmModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");

  const catalogue = useQuery({
    queryKey: ["providers", currentTenant?.id],
    queryFn: apiGetProviders,
    enabled: !!currentTenant?.id,
  });
  const stateOf = (id: string) => catalogue.data?.modes?.find((m) => m.provider === id);
  const llm = catalogue.data?.llm;

  const done = (message: string) => {
    toast.success(message);
    queryClient.invalidateQueries({ queryKey: ["providers"] });
    queryClient.invalidateQueries({ queryKey: ["integrations"] });
    queryClient.invalidateQueries({ queryKey: ["connection-health"] });
    setOpen(null);
    setKey("");
  };
  const failed = (title: string) => (err: ApiErrorLike) =>
    toast.error(title, { description: getApiErrorMessage(err, "Please check the key and try again.") });

  const connectDeepgram = useMutation({ mutationFn: apiConnectDeepgram, onSuccess: () => done("Deepgram connected"), onError: failed("Could not connect Deepgram") });
  const connectLlm = useMutation({ mutationFn: apiConnectLlm, onSuccess: () => done("Language model connected"), onError: failed("Could not connect the language model") });
  const disconnect = useMutation({
    mutationFn: (p: "deepgram" | "llm") => apiDeleteIntegration(p),
    onSuccess: () => done("Disconnected"),
    onError: failed("Could not disconnect"),
  });

  const presets = catalogue.data?.llm_presets ?? {};
  const chosen = presets[preset];

  const cards = [
    {
      id: "deepgram" as const,
      title: "Deepgram",
      tag: "Hears callers, with your own key",
      Icon: Mic,
      on: stateOf("deepgram")?.own_connected ?? false,
      text: "Understands callers with accents and mixed speech. Pick it for an agent under \"Hears callers with\"; the agent still speaks with Sarvam.",
    },
    {
      id: "llm" as const,
      title: "Your language model",
      tag: llm?.connected ? `${llm.label} · ${llm.model}` : "Claude, OpenAI, Gemini, Groq and more",
      Icon: Brain,
      on: !!llm?.connected,
      text: "Writes the replies with your own OpenAI-compatible account. Every agent in the workspace uses it instead of Sarvam's model.",
    },
  ];

  const TINT = { deepgram: "bg-emerald-100 text-emerald-700", llm: "bg-indigo-100 text-indigo-700" } as const
  const shown = only ? cards.filter((c) => c.id === only) : cards

  return (
    <>
      {shown.map((c) => (
        <IntegrationCard
          key={c.id}
          id={c.id}
          icon={c.Icon}
          tint={TINT[c.id]}
          name={c.title}
          tag={c.tag}
          status={hubStatusOf ? hubStatusOf(c.id) : c.on ? "unverified" : "available"}
          verification={verificationOf?.(c.id)}
          note="You pay the provider directly, with your own account."
          actions={
            c.on ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => confirm(`Disconnect ${c.title}? Agents that use it will use CallPlus's account if it is offered, otherwise Sarvam.`) && disconnect.mutate(c.id)}
                className="border-red-200 text-xs text-red-600 hover:bg-red-50"
              >
                Disconnect
              </Button>
            ) : (
              <Button size="sm" onClick={() => setOpen(c.id)} className="text-xs">
                {stateOf(c.id)?.own_connected ? "Reconnect" : "Add my key"}
              </Button>
            )
          }
        >
          <p>{c.text}</p>
          {stateOf(c.id) ? <ModeSwitch state={stateOf(c.id)!} /> : null}
        </IntegrationCard>
      ))}

      {/* Deepgram */}
      <Dialog open={open === "deepgram"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={(e) => { e.preventDefault(); connectDeepgram.mutate({ api_key: key.trim() }); }}>
            <DialogHeader>
              <DialogTitle>Connect Deepgram</DialogTitle>
              <DialogDescription className="text-xs">Create an API key in your Deepgram console and paste it here. We check it before saving.</DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5 py-4">
              <Label className="text-xs text-stone-700">API key *</Label>
              <Input type="password" value={key} onChange={(e) => setKey(e.target.value)} className="font-mono text-xs" required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(null)} className="text-xs">Cancel</Button>
              <Button type="submit" disabled={connectDeepgram.isPending} className="bg-primary text-xs text-white hover:bg-primary/85">{connectDeepgram.isPending ? "Checking…" : "Save key"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Language model */}
      <Dialog open={open === "llm"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              connectLlm.mutate({ preset, api_key: key.trim(), model: llmModel.trim() || undefined, base_url: baseUrl.trim() || undefined });
            }}
          >
            <DialogHeader>
              <DialogTitle>Connect your language model</DialogTitle>
              <DialogDescription className="text-xs">Any service that speaks the OpenAI chat format. We send one short test request before saving.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Provider</Label>
                <select
                  value={preset}
                  onChange={(e) => { setPreset(e.target.value); setLlmModel(""); }}
                  className="h-9 w-full rounded-md border border-stone-200 bg-card px-2.5 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none"
                >
                  {Object.entries(presets).map(([id, p]) => (
                    <option key={id} value={id}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">API key *</Label>
                <Input type="password" value={key} onChange={(e) => setKey(e.target.value)} className="font-mono text-xs" required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Model</Label>
                <Input value={llmModel} onChange={(e) => setLlmModel(e.target.value)} placeholder={chosen?.model || "model name"} className="font-mono text-xs" />
                <p className="text-[11px] text-stone-500">Leave empty for {chosen?.model || "your provider's default"}. Pick a fast model: callers are waiting.</p>
              </div>
              {preset === "custom" ? (
                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Chat completions address *</Label>
                  <Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://your-service.example.com/v1/chat/completions" className="font-mono text-xs" required />
                </div>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(null)} className="text-xs">Cancel</Button>
              <Button type="submit" disabled={connectLlm.isPending} className="bg-primary text-xs text-white hover:bg-primary/85">{connectLlm.isPending ? "Testing…" : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
