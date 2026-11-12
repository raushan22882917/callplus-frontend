"use client"

import * as React from "react"
import { API_BASE_URL } from "@/lib/api/client"
import { cn } from "@/lib/utils"
import type { WidgetTemplate } from "./widget-design"

export type PreviewView = "chat" | "lead" | "call" | "launcher"

const VIEWS: { id: PreviewView; label: string }[] = [
  { id: "chat", label: "Chat" },
  { id: "lead", label: "Details form" },
  { id: "call", label: "Call me" },
  { id: "launcher", label: "Closed" },
]

const widgetOrigin = () => API_BASE_URL.replace(/\/api\/v1\/?$/, "")

/**
 * The real widget script running in preview mode inside a frame served by the API (a separate origin from the app), so what the
 * business designs here is exactly what its visitors will see. Config and the visible
 * screen are pushed in with postMessage; no request leaves the frame.
 */
export function WidgetPreview({ config, className, view: wanted }: { config: Record<string, unknown>; className?: string; view?: PreviewView }) {
  const frame = React.useRef<HTMLIFrameElement>(null)
  const [view, setView] = React.useState<PreviewView>(wanted ?? "chat")
  // A page (like the setup wizard) can steer the preview to the screen it is talking about.
  const [seenWanted, setSeenWanted] = React.useState(wanted)
  if (wanted !== seenWanted) {
    setSeenWanted(wanted)
    if (wanted) setView(wanted)
  }
  const [ready, setReady] = React.useState(false)
  const origin = widgetOrigin()

  const post = React.useCallback((msg: unknown) => frame.current?.contentWindow?.postMessage(msg, origin), [origin])

  React.useEffect(() => {
    if (ready) post({ type: "axw-config", config })
  }, [config, ready, post])

  React.useEffect(() => {
    if (ready) post({ type: "axw-view", view })
  }, [view, ready, post])

  return (
    <div className={cn("flex flex-col", className)}>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Preview screen">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            role="tab"
            aria-selected={view === v.id}
            onClick={() => setView(v.id)}
            className={cn(
              "h-7 rounded-full border px-3 text-[12.5px] transition-colors",
              view === v.id ? "border-stone-900 bg-primary text-white" : "border-border bg-card text-stone-600 hover:border-stone-300"
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-[#eceff4]">
        <div className="flex items-center gap-1.5 border-b border-border bg-white px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-stone-300" />
          <span className="h-2 w-2 rounded-full bg-stone-300" />
          <span className="h-2 w-2 rounded-full bg-stone-300" />
          <span className="ml-3 h-5 flex-1 rounded-md bg-stone-100" />
        </div>
        <iframe
          ref={frame}
          title="Chat widget preview"
          src={`${origin}/api/v1/channels/webchat/preview`}
          onLoad={() => setTimeout(() => setReady(true), 120)}
          className="h-[640px] w-full border-0"
        />
      </div>
      <p className="mt-2 text-xs text-stone-500">
        This is a preview of how it looks. If you type here you get a sample reply and nothing is sent. To try a real conversation, save, copy
        the code to your website, or open the test link on this page.
      </p>
    </div>
  )
}

/** A small drawing of each template for the picker. */
export function TemplateThumb({ template, color }: { template: WidgetTemplate; color: string }) {
  const head: Record<WidgetTemplate, { bg: string; fg: string; r: number }> = {
    modern: { bg: color, fg: "#fff", r: 10 },
    minimal: { bg: "#fff", fg: "#0f172a", r: 5 },
    bold: { bg: "#0f172a", fg: "#fff", r: 14 },
    soft: { bg: `${color}22`, fg: "#0f172a", r: 12 },
  }
  const h = head[template]
  const bubble = template === "soft" ? `${color}26` : color
  return (
    <svg viewBox="0 0 120 96" className="h-24 w-full" aria-hidden="true">
      <rect width="120" height="96" fill="#f1f4f8" />
      <rect x="28" y="8" width="64" height="80" rx={h.r} fill="#fff" stroke="#dbe1ea" />
      <path d={`M28 ${8 + h.r}a${h.r} ${h.r} 0 0 1 ${h.r}-${h.r}h${64 - 2 * h.r}a${h.r} ${h.r} 0 0 1 ${h.r} ${h.r}v14h-64z`} fill={h.bg} />
      {template === "minimal" && <rect x="28" y="8" width="64" height="2.5" rx="1" fill={color} />}
      <circle cx="39" cy="22" r="4.5" fill={template === "modern" ? "#ffffff44" : color} />
      <rect x="47" y="18" width="22" height="3" rx="1.5" fill={h.fg} opacity="0.9" />
      <rect x="47" y="24" width="14" height="2.5" rx="1.2" fill={h.fg} opacity="0.5" />
      <rect x="34" y="40" width="26" height="9" rx={template === "minimal" ? 2 : 4.5} fill="#e9edf3" />
      <rect x="54" y="54" width="32" height="9" rx={template === "minimal" ? 2 : 4.5} fill={bubble} />
      <rect x="34" y="68" width="40" height="9" rx={template === "minimal" ? 2 : 4.5} fill="#e9edf3" />
      <circle cx="104" cy="82" r="7" fill={color} />
    </svg>
  )
}
