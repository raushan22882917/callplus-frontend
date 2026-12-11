"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner"
import { apiUpdateAIAgent } from "@/lib/api/endpoints";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import type { AIAgent } from "@/lib/types/api";
import { DEFAULT_SARVAM_VOICE, SARVAM_VOICES } from "@/lib/sarvam";
import { LanguageField } from "@/components/agents/language-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Form = Pick<
  AIAgent,
  "name" | "language" | "voice" | "greeting" | "max_call_duration_seconds" | "no_response_timeout_seconds" | "max_no_response_retries" | "no_response_prompt" | "max_duration_message" | "no_response_end_message"
>;

// The ⚙ button on the canvas: call-level settings that live on the agent, not in a node.
export function FlowSettingsDialog({ agent, open, onOpenChange }: { agent?: AIAgent; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState<Form | null>(null);
  const [names, setNames] = useState<{ written: string; spoken: string }[]>([]);
  useEffect(() => {
    if (open && agent)
      setF({
        name: agent.name,
        language: agent.language,
        voice: agent.voice,
        greeting: agent.greeting,
        max_call_duration_seconds: agent.max_call_duration_seconds,
        no_response_timeout_seconds: agent.no_response_timeout_seconds,
        max_no_response_retries: agent.max_no_response_retries,
        no_response_prompt: agent.no_response_prompt,
        max_duration_message: agent.max_duration_message,
        no_response_end_message: agent.no_response_end_message,
      });
    if (open && agent) setNames(Object.entries(agent.spoken_names ?? {}).map(([written, spoken]) => ({ written, spoken })));
  }, [open, agent]);
  const save = useMutation({
    mutationFn: (data: Form) => {
      const spoken_names: Record<string, string> = {};
      for (const n of names) if (n.written.trim() && n.spoken.trim()) spoken_names[n.written.trim()] = n.spoken.trim();
      return apiUpdateAIAgent(agent!.id, { ...data, spoken_names });
    },
    onSuccess: () => {
      toast.success("Agent settings saved");
      qc.invalidateQueries({ queryKey: ["ai-agent", agent!.id] });
      onOpenChange(false);
    },
    onError: (err: ApiErrorLike) => toast.error("Couldn't save settings", { description: getApiErrorMessage(err, "Please try again.") }),
  });
  if (!agent || !f) return null;
  const num = (v: string) => Math.max(0, Number(v) || 0);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Agent settings</DialogTitle>
          <DialogDescription>How every call with this agent starts, sounds and ends. Takes effect on the next call (and in tests) right away.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="s-name">Agent name</Label>
            <Input id="s-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="s-greeting">Greeting</Label>
            <Textarea id="s-greeting" rows={2} value={f.greeting || ""} onChange={(e) => setF({ ...f, greeting: e.target.value })} placeholder="Spoken as soon as the call connects. Leave empty to let the caller speak first." />
          </div>
          <LanguageField id="flow-agent-language" value={f.language} onChange={(v) => setF({ ...f, language: v })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Voice</Label>
              <Select value={f.voice || DEFAULT_SARVAM_VOICE} onValueChange={(v) => setF({ ...f, voice: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SARVAM_VOICES.map((v) => (
                    <SelectItem key={v.value} value={v.value}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <Label htmlFor="s-max">Max call length (s)</Label>
              <Input id="s-max" type="number" min={30} value={f.max_call_duration_seconds} onChange={(e) => setF({ ...f, max_call_duration_seconds: num(e.target.value) })} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-silence">Silence before prompt (s)</Label>
              <Input id="s-silence" type="number" min={2} value={f.no_response_timeout_seconds} onChange={(e) => setF({ ...f, no_response_timeout_seconds: num(e.target.value) })} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-retries">Silence retries</Label>
              <Input id="s-retries" type="number" min={0} value={f.max_no_response_retries} onChange={(e) => setF({ ...f, max_no_response_retries: num(e.target.value) })} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="s-np">When the caller goes quiet</Label>
            <Input id="s-np" value={f.no_response_prompt || ""} onChange={(e) => setF({ ...f, no_response_prompt: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="s-ne">After the last silence retry</Label>
            <Input id="s-ne" value={f.no_response_end_message || ""} onChange={(e) => setF({ ...f, no_response_end_message: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="s-md">When the call reaches its time limit</Label>
            <Input id="s-md" value={f.max_duration_message || ""} onChange={(e) => setF({ ...f, max_duration_message: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label>Pronunciation</Label>
            <p className="text-xs text-muted-foreground">
              Tell the voice how to say a name, such as your company. Callers hear the right-hand text; transcripts keep the name as written. Names with digits, like Autobot360, are otherwise read digit by digit.
            </p>
            <div className="grid gap-2">
              {names.map((n, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input aria-label="Written name" placeholder="Autobot360" maxLength={60} value={n.written} onChange={(e) => setNames(names.map((x, j) => (j === i ? { ...x, written: e.target.value } : x)))} />
                  <span className="text-muted-foreground">→</span>
                  <Input aria-label="How to say it" placeholder="Auto bot three sixty" maxLength={120} value={n.spoken} onChange={(e) => setNames(names.map((x, j) => (j === i ? { ...x, spoken: e.target.value } : x)))} />
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove pronunciation" onClick={() => setNames(names.filter((_, j) => j !== i))}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {names.length < 30 && (
                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setNames([...names, { written: "", spoken: "" }])}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add a name
                </Button>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate(f)} disabled={save.isPending}>
            {save.isPending && <Spinner className="mr-1.5 h-4 w-4 animate-spin" />}
            Save settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
