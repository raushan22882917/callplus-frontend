"use client"

import * as React from "react"
import { API_BASE_URL } from "@/lib/api/client"
import { BrowserVoiceCall, type VoiceEvent } from "@/components/calls/test-studio/voice-client"

export type WebCallState = "idle" | "connecting" | "live" | "ended" | "error"

/** Why a call could not start, in words a visitor understands. */
function friendly(err: unknown): string {
  const name = (err as { name?: string })?.name
  if (name === "NotAllowedError" || name === "SecurityError") return "The microphone is blocked. Allow it in your browser's address bar, then try again."
  if (name === "NotFoundError") return "We could not find a microphone on this device."
  return err instanceof Error && err.message ? err.message : "Something went wrong starting the call. Please try again."
}

/**
 * A voice call from this page to an AI agent, through the browser: no phone and no phone charges for the
 * visitor. `publicKey` is the web chat channel's public key (the same one the chat widget uses).
 */
export function useWebCall(publicKey: string) {
  const [state, setState] = React.useState<WebCallState>("idle")
  const [error, setError] = React.useState<string | null>(null)
  const [seconds, setSeconds] = React.useState(0)
  const [speaking, setSpeaking] = React.useState(false)
  const [muted, setMuted] = React.useState(false)
  const [level, setLevel] = React.useState(0)
  const callRef = React.useRef<BrowserVoiceCall | null>(null)
  const startedAt = React.useRef(0)

  const stopTimer = React.useRef<number | null>(null)
  const clearTimer = () => {
    if (stopTimer.current) window.clearInterval(stopTimer.current)
    stopTimer.current = null
  }

  const finish = React.useCallback((next: WebCallState = "ended") => {
    clearTimer()
    callRef.current?.stop()
    callRef.current = null
    setSpeaking(false)
    setLevel(0)
    setState((s) => (s === "error" ? s : next))
  }, [])

  React.useEffect(() => () => {
    clearTimer()
    callRef.current?.stop()
  }, [])

  const onEvent = React.useCallback(
    (e: VoiceEvent) => {
      if (e.type === "level") setLevel(e.level)
      else if (e.type === "speaking") setSpeaking(e.speaking)
      else if (e.type === "closed") finish("ended")
      else if (e.type === "error") {
        setError(e.message)
        setState("error")
        finish("error")
      }
    },
    [finish],
  )

  const start = React.useCallback(async () => {
    setError(null)
    setSeconds(0)
    setMuted(false)
    setState("connecting")
    try {
      // Plain text body, like the chat widget: it skips the browser's CORS pre-flight on other websites.
      const res = await fetch(`${API_BASE_URL}/channels/webcall/${encodeURIComponent(publicKey)}/start`, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: "{}",
      })
      const body = (await res.json().catch(() => ({}))) as { ws_url?: string; detail?: string }
      if (!res.ok || !body.ws_url) throw new Error(body.detail || "Calls are not available right now.")
      const call = new BrowserVoiceCall(onEvent)
      callRef.current = call
      await call.start(body.ws_url)
      startedAt.current = Date.now()
      setState("live")
      stopTimer.current = window.setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)), 500)
    } catch (err) {
      callRef.current?.stop()
      callRef.current = null
      clearTimer()
      setError(friendly(err))
      setState("error")
    }
  }, [publicKey, onEvent])

  const end = React.useCallback(() => finish("ended"), [finish])
  const toggleMute = React.useCallback(() => {
    setMuted((m) => {
      callRef.current?.setMuted(!m)
      return !m
    })
  }, [])

  return { state, error, seconds, speaking, muted, level, start, end, toggleMute }
}
