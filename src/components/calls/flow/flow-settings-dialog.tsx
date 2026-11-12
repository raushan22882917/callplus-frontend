"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner"
import { apiUpdateAIAgent } from "@/lib/api/endpoints";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import type { AIAgent } from "@/lib/types/api";
import { SARVAM_VOICES } from "@/lib/sarvam";
import { LanguageField } from "@/components/agents/language-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Form = Pick<
  AIAgent,
  "name" | "language" | "voice" | "greeting" | "max_call_duration_seconds" | "no_response_timeout_seconds" | "max_no_response_retries" | "no_response_prompt" | "max_duration_message" | "no_response_end_message" | "detect_voicemail" | "voicemail_message"
>;

// The ⚙ button on the canvas: call-level settings that live on the agent, not in a node.
export function FlowSettingsDialog({ agent, open, onOpenChange }: { agent?: AIAgent; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState<Form | null>(null);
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
        detect_voicemail: agent.detect_voicemail ?? false,
        voicemail_message: agent.voicemail_message ?? null,
      });
  }, [open, agent]);
  const save = useMutation({
    mutationFn: (data: Form) => apiUpdateAIAgent(agent!.id, { ...data, voicemail_message: data.voicemail_message?.trim() || null }),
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
              <Select value={f.voice || "priya"} onValueChange={(v) => setF({ ...f, voice: v })}>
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
          <div className="grid gap-3 rounded-lg border p-3">
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>
                <span className="font-medium">Detect answering machines</span>
                <span className="block text-xs text-muted-foreground">On outbound calls, stop talking to a voicemail greeting instead of reading the script to it.</span>
              </span>
              <Switch checked={!!f.detect_voicemail} onCheckedChange={(v) => setF({ ...f, detect_voicemail: v })} aria-label="Detect answering machines" />
            </label>
            {f.detect_voicemail && (
              <div className="grid gap-1.5">
                <Label htmlFor="s-vm">Message to leave after the beep (optional)</Label>
                <Textarea id="s-vm" rows={2} maxLength={500} value={f.voicemail_message || ""} onChange={(e) => setF({ ...f, voicemail_message: e.target.value })} placeholder="Leave empty to simply hang up. Spoken in a standard phone voice." />
              </div>
            )}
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
