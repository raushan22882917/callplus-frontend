"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Mic } from "lucide-react";
import { VoiceCloneDialog } from "@/components/agents/voice-clone-dialog";
import { apiGetProviders, apiListVoiceClones } from "@/lib/api/endpoints";
import type { VoiceClone } from "@/lib/types/api";
import { useAuthStore } from "@/lib/stores/auth-store";
import { SARVAM_LANGUAGES, SARVAM_VOICES } from "@/lib/sarvam";
import { Label } from "@/components/ui/label";

const SELECT =
  "h-8 w-full rounded-md border border-stone-200 bg-card px-2.5 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none";

/**
 * Who hears callers for an agent, and the Sarvam voice it speaks with. Sarvam is built in; Deepgram becomes
 * available once the workspace connects its own key.
 */
export function SpeechProviderFields({
  stt,
  voice,
  onStt,
  onVoice,
  language,
  onLanguage,
}: {
  stt: "sarvam" | "deepgram";
  voice: string;
  onStt: (v: "sarvam" | "deepgram") => void;
  onVoice: (v: string) => void;
  /** The agent's language, so choosing a Sarvam cloned voice can move it to one that voice speaks. */
  language?: string;
  onLanguage?: (v: string) => void;
}) {
  const { currentTenant } = useAuthStore();
  const [cloneOpen, setCloneOpen] = useState(false);
  const catalogue = useQuery({ queryKey: ["providers", currentTenant?.id], queryFn: apiGetProviders, enabled: !!currentTenant?.id });
  const ok = (list: "stt" | "tts", id: string) => !!catalogue.data?.[list].find((p) => p.id === id)?.connected;

  const clones = useQuery({ queryKey: ["voice-clones", currentTenant?.id], queryFn: apiListVoiceClones, enabled: !!currentTenant?.id, retry: false });
  const sarvamClones = (clones.data ?? []).filter((c) => c.provider === "sarvam");

  // Choosing a cloned voice also moves the agent to a language that voice speaks, if it was on another.
  const useClone = (clone: VoiceClone) => {
    onVoice(clone.provider_voice_id);
    if (language && !SARVAM_LANGUAGES.some((l) => l.value === language)) onLanguage?.(clone.language ?? "hi-IN");
  };

  return (
    <>
      <div className="space-y-1.5">
        <Label className="text-xs text-stone-700">Hears callers with</Label>
        <select value={stt} onChange={(e) => onStt(e.target.value as "sarvam" | "deepgram")} className={SELECT}>
          <option value="sarvam">Sarvam (India, 22 languages)</option>
          <option value="deepgram" disabled={!ok("stt", "deepgram") && stt !== "deepgram"}>
            Deepgram (your own key){ok("stt", "deepgram") ? "" : " – connect first"}
          </option>
        </select>
        {!ok("stt", "deepgram") && stt !== "deepgram" && (
          <p className="text-[11px] text-stone-500">
            To hear callers with Deepgram, connect your Deepgram account under{" "}
            <Link href="/integrations" className="underline underline-offset-2">Integrations</Link>.
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-stone-700">Voice</Label>
        <select value={voice} onChange={(e) => onVoice(e.target.value)} className={`${SELECT} capitalize font-mono`}>
          {voice.startsWith("svc-") && !sarvamClones.some((c) => c.provider_voice_id === voice) && <option value={voice}>Cloned voice</option>}
          {sarvamClones.length > 0 && (
            <optgroup label="Your cloned voices">
              {sarvamClones.map((c) => (
                <option key={c.id} value={c.provider_voice_id}>{c.name} (cloned)</option>
              ))}
            </optgroup>
          )}
          <optgroup label="Sarvam voices">
            {SARVAM_VOICES.map((v) => (
              <option key={v.value} value={v.value}>{v.label}</option>
            ))}
          </optgroup>
        </select>
        <button type="button" onClick={() => setCloneOpen(true)} className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-primary underline-offset-2 hover:underline">
          <Mic className="h-3 w-3" /> Clone a voice
        </button>
        <VoiceCloneDialog open={cloneOpen} onOpenChange={setCloneOpen} onUse={useClone} />
      </div>
    </>
  );
}
