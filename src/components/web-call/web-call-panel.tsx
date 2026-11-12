"use client"

import * as React from "react"
import { Mic, MicOff, Phone, PhoneOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import { useWebCall } from "./use-web-call"

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`

/**
 * The call card: a glowing orb that swells with the agent's voice and your own, the timer, and the
 * start, mute and hang-up buttons. Used in the website's "Talk to the AI" dialog and on /call/<key>.
 */
export function WebCallPanel({ publicKey, title = "Talk to our AI", className }: { publicKey: string; title?: string; className?: string }) {
  const call = useWebCall(publicKey)
  const live = call.state === "live"
  const busy = call.state === "connecting"
  // The orb swells with whoever is talking: the agent while it speaks, otherwise you.
  const pulse = live ? (call.speaking ? 0.55 + 0.25 * Math.sin(call.seconds * 7) ** 2 : Math.min(1, call.level * 1.6)) : 0

  const status = {
    idle: "Tap to start a free voice call. No phone needed.",
    connecting: "Connecting you…",
    live: call.speaking ? "The AI is speaking…" : call.muted ? "You are muted" : "Listening… go ahead and speak",
    ended: `Call ended · ${clock(call.seconds)}`,
    error: call.error ?? "Something went wrong.",
  }[call.state]

  return (
    <div className={cn("flex flex-col items-center gap-6 text-center", className)}>
      <div className="space-y-1">
        <h2 className="text-[20px] font-semibold tracking-tight text-white">{title}</h2>
        <p aria-live="polite" className={cn("min-h-[1.5rem] text-[14px]", call.state === "error" ? "text-red-300" : "text-[#9fbdf0]")}>{status}</p>
      </div>

      <div className="relative grid h-44 w-44 place-items-center">
        <span aria-hidden className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(43,132,255,0.35),transparent_68%)]" style={{ transform: `scale(${1 + pulse * 0.35})`, transition: "transform 120ms ease-out" }} />
        <span aria-hidden className={cn("absolute inset-5 rounded-full border border-[#00D4FF]/40", live && "animate-ping [animation-duration:2.4s]")} />
        <span aria-hidden className="absolute inset-5 rounded-full border border-foreground/15" style={{ transform: `scale(${1 + pulse * 0.18})`, transition: "transform 120ms ease-out" }} />
        {busy ? (
          <Spinner className="h-14 w-14" />
        ) : live ? (
          <span aria-hidden className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-b from-[#4aa8ff] to-[#2b84ff] shadow-[0_0_40px_rgba(43,132,255,0.6)]" style={{ transform: `scale(${1 + pulse * 0.2})`, transition: "transform 120ms ease-out" }}>
            <Phone className="h-8 w-8 text-white" fill="white" strokeWidth={2} />
          </span>
        ) : (
          <button type="button" onClick={call.start} aria-label="Start call" className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-b from-[#00e08a] to-[#00D66B] shadow-[0_0_40px_rgba(0,214,107,0.5)] transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00D66B]">
            <Phone className="h-8 w-8 text-[#06142F]" fill="#06142F" strokeWidth={2} />
          </button>
        )}
      </div>

      {live ? (
        <div className="flex flex-col items-center gap-4">
          <p className="text-[28px] font-medium tabular-nums tracking-tight text-white">{clock(call.seconds)}</p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={call.toggleMute} aria-pressed={call.muted} aria-label={call.muted ? "Unmute" : "Mute"} className={cn("grid h-12 w-12 place-items-center rounded-full border transition", call.muted ? "border-white bg-white text-[#06142F]" : "border-foreground/20 bg-foreground/10 text-white hover:bg-foreground/20")}>
              {call.muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
            <button type="button" onClick={call.end} aria-label="End call" className="grid h-14 w-14 place-items-center rounded-full bg-[#FF3040] text-white shadow-[0_0_24px_rgba(255,48,64,0.5)] transition hover:scale-105">
              <PhoneOff className="h-6 w-6" />
            </button>
          </div>
        </div>
      ) : call.state === "ended" || call.state === "error" ? (
        <button type="button" onClick={call.start} className="rounded-lg bg-gradient-to-b from-[#4aa8ff] to-[#2b84ff] px-5 py-2.5 text-[14px] font-medium text-white shadow-[0_6px_20px_-6px_rgba(43,132,255,0.7)] transition hover:brightness-110">
          {call.state === "ended" ? "Call again" : "Try again"}
        </button>
      ) : null}

      <p className="max-w-xs text-[11.5px] leading-5 text-[#7f9bd0]">
        This is an AI assistant. Your voice is processed to answer you, and the call may be recorded and transcribed. Use headphones for the best sound.
      </p>
    </div>
  )
}
