"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mic, Play, Square, Trash2, Upload, Check, RotateCcw } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { apiCreateVoiceClone, apiDeleteVoiceClone, apiGetVoiceCloneScript, apiListVoiceClones, apiPreviewVoiceClone } from "@/lib/api/endpoints";
import { WavRecorder, audioFileSeconds } from "@/lib/wav-recorder";
import { useAuthStore } from "@/lib/stores/auth-store";
import type { VoiceClone } from "@/lib/types/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

type Take = { blob: Blob; seconds: number; filename: string };

/**
 * Clone a voice for an agent: the speaker agrees to the consent statement, reads a short passage (or uploads a
 * recording), and the voice appears in the agent's voice list. Also lists, previews and deletes the workspace's voices.
 */
export function VoiceCloneDialog({
  open,
  onOpenChange,
  onUse,
  defaultProvider = "elevenlabs",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the chosen voice when the user presses "Use this voice". */
  onUse?: (clone: VoiceClone) => void;
  /** Which provider to offer first. */
  defaultProvider?: "elevenlabs" | "sarvam";
}) {
  const queryClient = useQueryClient();
  const { currentTenant } = useAuthStore();
  const [tab, setTab] = useState<"new" | "mine">("new");

  const [provider, setProvider] = useState<"elevenlabs" | "sarvam">(defaultProvider);
  const [language, setLanguage] = useState("hi-IN");
  const script = useQuery({
    queryKey: ["voice-clone-script", currentTenant?.id, provider],
    queryFn: () => apiGetVoiceCloneScript(provider),
    enabled: open && !!currentTenant?.id,
  });
  const clones = useQuery({ queryKey: ["voice-clones", currentTenant?.id], queryFn: apiListVoiceClones, enabled: open && !!currentTenant?.id });

  // ---- the new voice
  const [name, setName] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [consent, setConsent] = useState(false);
  const [take, setTake] = useState<Take | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const recorder = useRef<WavRecorder | null>(null);
  const timer = useRef<number | null>(null);
  const [takeUrl, setTakeUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!take) return setTakeUrl(null);
    const url = URL.createObjectURL(take.blob);
    setTakeUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [take]);

  useEffect(() => () => {
    recorder.current?.cancel();
    if (timer.current) window.clearInterval(timer.current);
  }, []);

  const min = script.data?.min_seconds ?? 20;
  const max = script.data?.max_seconds ?? 600;

  const startRecording = async () => {
    try {
      const r = new WavRecorder(setLevel);
      await r.start();
      recorder.current = r;
      setTake(null);
      setSeconds(0);
      setRecording(true);
      timer.current = window.setInterval(() => {
        const s = r.seconds;
        setSeconds(s);
        if (s >= Math.min(max, 120)) void stopRecording();
      }, 250);
    } catch {
      toast.error("The microphone is blocked", { description: "Allow the microphone in your browser's address bar, then try again." });
    }
  };

  const stopRecording = async () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    const r = recorder.current;
    recorder.current = null;
    if (!r) return;
    const { blob, seconds: len } = await r.stop();
    setRecording(false);
    setLevel(0);
    setTake({ blob, seconds: len, filename: "voice.wav" });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const len = await audioFileSeconds(file);
      setTake({ blob: file, seconds: len, filename: file.name });
    } catch {
      toast.error("We could not read that file", { description: "Upload a WAV, MP3, M4A or FLAC recording." });
    }
  };

  const reset = () => {
    setName("");
    setSpeaker("");
    setConsent(false);
    setTake(null);
  };

  const create = useMutation({
    mutationFn: () => {
      const form = new FormData();
      form.set("name", name.trim());
      form.set("speaker_name", speaker.trim());
      form.set("consent", "true");
      form.set("consent_version", script.data!.version);
      form.set("provider", provider);
      if (provider === "sarvam") form.set("language", language);
      form.set("duration_seconds", String(Math.round(take!.seconds)));
      form.set("file", take!.blob, take!.filename);
      return apiCreateVoiceClone(form);
    },
    onSuccess: (clone) => {
      toast.success(`Voice "${clone.name}" is ready`, {
        description: clone.requires_verification ? "ElevenLabs asks the speaker to verify this voice before it can be used." : "It now appears in the voice list.",
      });
      reset();
      setTab("mine");
      queryClient.invalidateQueries({ queryKey: ["voice-clones"] });
      queryClient.invalidateQueries({ queryKey: ["voice-clone-script"] });
      queryClient.invalidateQueries({ queryKey: ["elevenlabs-voices"] });
    },
    onError: (err: ApiErrorLike) => toast.error("Could not clone the voice", { description: getApiErrorMessage(err, "Please try again.") }),
  });

  // ---- the existing voices
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const play = async (clone: VoiceClone) => {
    try {
      setPlaying(clone.id);
      const blob = await apiPreviewVoiceClone(clone.id);
      audio.current?.pause();
      const el = new Audio(URL.createObjectURL(blob));
      audio.current = el;
      el.onended = () => setPlaying(null);
      await el.play();
    } catch (err) {
      setPlaying(null);
      toast.error("Could not play the voice", { description: getApiErrorMessage(err as ApiErrorLike, "Please try again.") });
    }
  };
  const remove = useMutation({
    mutationFn: (id: string) => apiDeleteVoiceClone(id),
    onSuccess: () => {
      toast.success("Voice deleted");
      queryClient.invalidateQueries({ queryKey: ["voice-clones"] });
      queryClient.invalidateQueries({ queryKey: ["voice-clone-script"] });
      queryClient.invalidateQueries({ queryKey: ["elevenlabs-voices"] });
    },
    onError: (err: ApiErrorLike) => toast.error("Could not delete the voice", { description: getApiErrorMessage(err, "Please try again.") }),
  });

  const info = script.data;
  const tooShort = !!take && take.seconds < min;
  const ready = !!info?.available && name.trim() && speaker.trim() && consent && take && !tooShort && take.seconds <= max && (provider !== "sarvam" || !!language);
  const full = !!info && info.used >= info.limit;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { recorder.current?.cancel(); setRecording(false); audio.current?.pause(); } onOpenChange(o); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Clone a voice</DialogTitle>
          <DialogDescription className="text-xs">
            Make a synthetic copy of a person&apos;s voice, with their permission, for an AI agent to speak with on calls.
          </DialogDescription>
        </DialogHeader>

        <div role="tablist" className="flex gap-1 rounded-lg border border-stone-200 bg-stone-100/70 p-1 text-xs">
          {([["new", "New voice"], ["mine", `My voices${clones.data ? ` (${clones.data.length})` : ""}`]] as const).map(([id, label]) => (
            <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("flex-1 rounded-md px-3 py-1.5 font-medium transition", tab === id ? "bg-primary text-white" : "text-stone-600 hover:bg-stone-200/60")}>
              {label}
            </button>
          ))}
        </div>

        {script.isLoading ? (
          <div className="grid place-items-center py-10"><Spinner className="h-8 w-8" /></div>
        ) : info && !info.available ? (
          <p className="rounded-lg border border-amber-300/40 bg-amber-50 p-3 text-xs text-amber-800">
            Connect your {provider === "sarvam" ? "Sarvam" : "ElevenLabs"} account under Integrations (or use CallPlus&apos;s, if it is offered) before cloning a voice.
          </p>
        ) : tab === "new" ? (
          <div className="space-y-4">
            {full ? (
              <p className="rounded-lg border border-amber-300/40 bg-amber-50 p-3 text-xs text-amber-800">
                This workspace has reached its limit of {info?.limit} cloned voice{info?.limit === 1 ? "" : "s"}. Delete one under My voices to make another.
              </p>
            ) : null}

            <div role="radiogroup" aria-label="Voice provider" className="flex gap-1 rounded-lg border border-stone-200 bg-stone-100/70 p-1 text-xs">
              {([["elevenlabs", "ElevenLabs", "Worldwide languages"], ["sarvam", "Sarvam", "Indian languages"]] as const).map(([id, label, hint]) => (
                <button key={id} type="button" role="radio" aria-checked={provider === id} onClick={() => { setProvider(id); setConsent(false); }} className={cn("flex-1 rounded-md px-3 py-1.5 text-left transition", provider === id ? "bg-primary text-white" : "text-stone-600 hover:bg-stone-200/60")}>
                  <span className="block font-medium">{label}</span>
                  <span className={cn("block text-[10px]", provider === id ? "text-white/80" : "text-stone-500")}>{hint}</span>
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Name of this voice *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Asha, front desk" maxLength={80} className="text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Whose voice is it? *</Label>
                <Input value={speaker} onChange={(e) => setSpeaker(e.target.value)} placeholder="Full name of the speaker" maxLength={120} className="text-xs" />
              </div>
            </div>

            {provider === "sarvam" && info?.languages ? (
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Language this voice will speak *</Label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)} className="h-8 w-full rounded-md border border-stone-200 bg-card px-2.5 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none">
                  {Object.entries(info.languages).map(([code, label]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>
                <p className="text-[11px] text-stone-500">Read the passage below in this language if you can. The voice can also speak the others.</p>
              </div>
            ) : null}

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs leading-5 text-stone-700">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#2b84ff]" />
              <span><strong className="font-medium text-stone-900">Consent. </strong>{info?.consent_text}</span>
            </label>

            <div className="space-y-2">
              <Label className="text-xs text-stone-700">Read this aloud in a quiet room, at a normal pace *</Label>
              <p className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-[13px] leading-6 text-stone-800">{info?.reading_passage}</p>
              <div className="flex flex-wrap items-center gap-2">
                {recording ? (
                  <Button type="button" size="sm" onClick={() => void stopRecording()} className="bg-red-600 text-xs text-white hover:bg-red-500">
                    <Square className="mr-1.5 h-3.5 w-3.5" fill="currentColor" /> Stop · {clock(seconds)}
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" onClick={() => void startRecording()} className="text-xs">
                    {take ? <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> : <Mic className="mr-1.5 h-3.5 w-3.5" />}
                    {take ? "Record again" : "Record"}
                  </Button>
                )}
                <label className={cn("inline-flex h-8 cursor-pointer items-center rounded-md border border-stone-200 px-3 text-xs font-medium text-stone-700 hover:bg-stone-100", recording && "pointer-events-none opacity-50")}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" /> Upload a recording
                  <input type="file" accept="audio/*" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
                </label>
                {recording ? (
                  <span aria-hidden className="h-2 w-24 overflow-hidden rounded-full bg-stone-200">
                    <span className="block h-full rounded-full bg-emerald-500 transition-[width] duration-100" style={{ width: `${Math.round(level * 100)}%` }} />
                  </span>
                ) : null}
              </div>
              {take && takeUrl ? (
                <div className="space-y-1">
                  <audio controls src={takeUrl} className="h-9 w-full" />
                  <p className={cn("text-[11px]", tooShort ? "text-red-600" : "text-stone-500")}>
                    {clock(take.seconds)} recorded.
                    {tooShort ? ` Record at least ${min} seconds; 30 to 60 seconds gives the best copy.` : take.seconds < 30 ? " A little longer (30 to 60 seconds) sounds better." : " Listen back: if it sounds clear, create the voice."}
                  </p>
                </div>
              ) : (
                <p className="text-[11px] text-stone-500">At least {min} seconds. Only one person speaking, no music or background noise.</p>
              )}
            </div>

            <Button type="button" disabled={!ready || full || create.isPending} onClick={() => create.mutate()} className="w-full bg-primary text-xs text-white hover:bg-primary/85">
              {create.isPending ? <><Spinner className="mr-2 h-4 w-4" /> Creating the voice…</> : <><Check className="mr-1.5 h-4 w-4" /> Create voice</>}
            </Button>
            <p className="text-[11px] leading-4 text-stone-500">
              The recording is sent to {provider === "sarvam" ? "Sarvam AI" : "ElevenLabs"} to make the voice and is not kept by CallPlus. Callers are told they are speaking to an AI assistant. Only clone a voice you have the right to use.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {clones.data && clones.data.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-500">No cloned voices yet. Make one under New voice.</p>
            ) : null}
            {clones.data?.map((c) => (
              <div key={c.id} className="flex items-center gap-3 rounded-lg border border-stone-200 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-900">{c.name}</p>
                  <p className="truncate text-[11px] text-stone-500">
                    {c.provider === "sarvam" ? "Sarvam" : "ElevenLabs"} · {c.speaker_name} · {new Date(c.created_at).toLocaleDateString()}
                    {c.requires_verification ? " · needs verification at the provider" : ""}
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => void play(c)} disabled={playing === c.id} className="h-8 px-2.5 text-xs" aria-label={`Hear ${c.name}`}>
                  {playing === c.id ? <Spinner className="h-4 w-4" /> : <Play className="h-3.5 w-3.5" />}
                </Button>
                {onUse ? (
                  <Button type="button" size="sm" onClick={() => { onUse(c); onOpenChange(false); }} className="h-8 bg-primary px-3 text-xs text-white hover:bg-primary/85">
                    Use this voice
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={remove.isPending}
                  onClick={() => confirm(`Delete the voice "${c.name}"? This also removes it from ${c.provider === "sarvam" ? "Sarvam" : "ElevenLabs"}.`) && remove.mutate(c.id)}
                  className="h-8 border-red-200 px-2.5 text-red-600 hover:bg-red-50"
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            {info ? <p className="pt-1 text-[11px] text-stone-500">{info.used} of {info.limit} voices used.</p> : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
