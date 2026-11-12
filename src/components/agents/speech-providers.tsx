"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Mic } from "lucide-react";
import { VoiceCloneDialog } from "@/components/agents/voice-clone-dialog";
import { apiGetElevenLabsVoices, apiGetProviders, apiListVoiceClones } from "@/lib/api/endpoints";
import type { VoiceClone } from "@/lib/types/api";
import { useAuthStore } from "@/lib/stores/auth-store";
import { SARVAM_LANGUAGES, SARVAM_VOICES } from "@/lib/sarvam";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SELECT =
  "h-8 w-full rounded-md border border-stone-200 bg-card px-2.5 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none";

/**
 * Who hears and who speaks for an agent, and the voice. Sarvam is built in and serves India. Deepgram and
 * ElevenLabs serve the rest of the world and become available once the workspace connects its own keys.
 */
export function SpeechProviderFields({
  stt,
  tts,
  voice,
  onStt,
  onTts,
  onVoice,
  language,
  onLanguage,
}: {
  stt: "sarvam" | "deepgram";
  tts: "sarvam" | "elevenlabs";
  voice: string;
  onStt: (v: "sarvam" | "deepgram") => void;
  onTts: (v: "sarvam" | "elevenlabs") => void;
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

  // Choosing a cloned voice also sets who speaks, and for a Sarvam voice a language it can speak.
  const useClone = (clone: VoiceClone) => {
    onTts(clone.provider === "sarvam" ? "sarvam" : "elevenlabs");
    onVoice(clone.provider_voice_id);
    if (clone.provider === "sarvam" && language && !SARVAM_LANGUAGES.some((l) => l.value === language)) onLanguage?.(clone.language ?? "hi-IN");
  };

  const voices = useQuery({
    queryKey: ["elevenlabs-voices", currentTenant?.id],
    queryFn: apiGetElevenLabsVoices,
    enabled: tts === "elevenlabs" && !!currentTenant?.id,
    retry: false,
  });

  return (
    <>
      <div className="space-y-1.5">
        <Label className="text-xs text-stone-700">Hears callers with</Label>
        <select value={stt} onChange={(e) => onStt(e.target.value as "sarvam" | "deepgram")} className={SELECT}>
          <option value="sarvam">Sarvam (India, 22 languages)</option>
          <option value="deepgram" disabled={!ok("stt", "deepgram") && stt !== "deepgram"}>
            Deepgram (worldwide){ok("stt", "deepgram") ? "" : " – connect first"}
          </option>
        </select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-stone-700">Speaks with</Label>
        <select value={tts} onChange={(e) => onTts(e.target.value as "sarvam" | "elevenlabs")} className={SELECT}>
          <option value="sarvam">Sarvam (India, 11 languages)</option>
          <option value="elevenlabs" disabled={!ok("tts", "elevenlabs") && tts !== "elevenlabs"}>
            ElevenLabs (worldwide){ok("tts", "elevenlabs") ? "" : " – connect first"}
          </option>
        </select>
        {(!ok("stt", "deepgram") || !ok("tts", "elevenlabs")) && (
          <p className="text-[11px] text-stone-500">
            For callers outside India, connect your Deepgram and ElevenLabs accounts under{" "}
            <Link href="/integrations" className="underline underline-offset-2">Integrations</Link>.
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-stone-700">Voice</Label>
        {tts === "elevenlabs" ? (
          voices.data && voices.data.length > 0 ? (
            <select value={voice} onChange={(e) => onVoice(e.target.value)} className={SELECT}>
              {!voices.data.some((v) => v.voice_id === voice) && <option value={voice}>{voice || "Choose a voice"}</option>}
              {voices.data.map((v) => (
                <option key={v.voice_id} value={v.voice_id}>
                  {v.name}
                  {v.labels?.accent ? ` · ${v.labels.accent}` : ""}
                  {v.labels?.gender ? ` · ${v.labels.gender}` : ""}
                </option>
              ))}
            </select>
          ) : (
            <>
              <Input value={voice} onChange={(e) => onVoice(e.target.value.trim())} placeholder="ElevenLabs voice ID" className="font-mono text-xs" />
              <p className="text-[11px] text-stone-500">
                {voices.isLoading ? "Loading your voices…" : "Paste a voice ID from your ElevenLabs voice library."}
              </p>
            </>
          )
        ) : (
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
        )}
        <button type="button" onClick={() => setCloneOpen(true)} className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-primary underline-offset-2 hover:underline">
          <Mic className="h-3 w-3" /> Clone a voice
        </button>
        <VoiceCloneDialog open={cloneOpen} onOpenChange={setCloneOpen} onUse={useClone} defaultProvider={tts === "sarvam" ? "sarvam" : "elevenlabs"} />
      </div>
    </>
  );
}
