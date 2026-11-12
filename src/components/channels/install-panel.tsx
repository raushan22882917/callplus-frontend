"use client"

import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { Check, CheckCircle2, Copy, ExternalLink } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { apiGetWebChatStatus } from "@/lib/api/channels"
import { cn } from "@/lib/utils"
import { parseOrigins, timeAgo } from "./widget-design"

type Platform = { id: string; name: string; steps: string[]; code?: (snippet: string) => string }

/** Pulls the script address and key out of the embed snippet, for platforms that load scripts from code. */
function parts(snippet: string): { src: string; key: string } {
  return { src: /src="([^"]+)"/.exec(snippet)?.[1] ?? "", key: /data-key="([^"]+)"/.exec(snippet)?.[1] ?? "" }
}

export const PLATFORMS: Platform[] = [
  {
    id: "html",
    name: "Any website",
    steps: ["Open the page template that every page shares (often a footer or layout file).", "Paste the code just before the closing </body> tag.", "Publish, then reload your site."],
  },
  {
    id: "wordpress",
    name: "WordPress",
    steps: ["Install the free “Insert Headers and Footers” plugin, or open Appearance → Theme file editor.", "Paste the code into the Footer scripts box.", "Save, then open your site in a private window."],
  },
  {
    id: "shopify",
    name: "Shopify",
    steps: ["Online Store → Themes → three dots → Edit code.", "Open layout/theme.liquid.", "Paste the code just before </body> and save."],
  },
  {
    id: "wix",
    name: "Wix or Squarespace",
    steps: ["Wix: Settings → Custom code → Add code. Squarespace: Settings → Advanced → Code injection → Footer.", "Paste the code and apply it to all pages, at the end of the body.", "Publish your site."],
  },
  {
    id: "gtm",
    name: "Google Tag Manager",
    steps: ["Tags → New → Custom HTML.", "Paste the code and trigger it on All Pages.", "Submit and publish the container."],
  },
  {
    id: "react",
    name: "React or Next.js",
    steps: ["Add this once, in your root layout or app component.", "It loads the chat on every page of your app."],
    code: (snippet) => {
      const { src, key } = parts(snippet)
      return `useEffect(() => {\n  const s = document.createElement("script")\n  s.src = "${src}"\n  s.dataset.key = "${key}"\n  s.async = true\n  document.body.appendChild(s)\n}, [])`
    },
  },
]

export function CopyButton({ text, label = "Copy code" }: { text: string; label?: string }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1800)
        } catch {
          /* clipboard blocked: the text is selectable on screen */
        }
      }}
    >
      {copied ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
      {copied ? "Copied" : label}
    </Button>
  )
}

/** Shows whether a real website has loaded the widget yet, checking every few seconds. */
export function ConnectionStatus({ active }: { active: boolean }) {
  const status = useQuery({ queryKey: ["web-chat-status"], queryFn: apiGetWebChatStatus, enabled: active, refetchInterval: active ? 4000 : false })
  const data = status.data
  if (data?.connected) {
    return (
      <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
        <p className="flex items-center gap-2 text-[13.5px] font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" aria-hidden /> Connected. Your website is showing the chat.
        </p>
        <ul className="mt-2 space-y-0.5 text-[12.5px] text-emerald-800">
          {data.sites.map((s) => (
            <li key={s.site}>
              {s.site} <span className="text-emerald-700/80">· seen {timeAgo(s.last_seen_at)}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }
  return (
    <div role="status" className="rounded-lg border border-border bg-stone-50 p-4">
      <p className="flex items-center gap-2 text-[13.5px] font-medium">
        {status.isError ? null : <Spinner className="h-4 w-4 animate-spin text-stone-400" aria-hidden />}
        {status.isError ? "Couldn't check the connection." : "Waiting for your website…"}
      </p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
        Paste the code, publish, then open your site in a new tab. This turns green by itself as soon as the chat loads there.
      </p>
      {data?.test_url ? (
        <a href={data.test_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium underline underline-offset-2">
          Or try the chat now on a test page <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      ) : null}
    </div>
  )
}

export function InstallPanel({
  snippet,
  origins,
  onOrigins,
  canManage,
  active,
}: {
  snippet: string | null
  origins: string
  onOrigins: (v: string) => void
  canManage: boolean
  active: boolean
}) {
  const [platform, setPlatform] = React.useState("html")
  const chosen = PLATFORMS.find((p) => p.id === platform) ?? PLATFORMS[0]
  const parsed = parseOrigins(origins)

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>Your embed code</Label>
        {snippet ? (
          <>
            <pre className="overflow-x-auto rounded-lg border border-border bg-stone-50 p-3 font-mono text-[12px] leading-relaxed text-stone-700">{snippet}</pre>
            <CopyButton text={snippet} />
          </>
        ) : (
          <p className="text-[13px] text-muted-foreground">Your code appears here once the chat is saved. Go back one step and continue.</p>
        )}
      </div>

      <div className="space-y-3">
        <p className="text-[13px] font-medium">Where do you want it?</p>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Website platform">
          {PLATFORMS.map((p) => (
            <button
              key={p.id}
              role="tab"
              type="button"
              aria-selected={platform === p.id}
              onClick={() => setPlatform(p.id)}
              className={cn("h-7 rounded-full border px-3 text-[12.5px] transition-colors", platform === p.id ? "border-stone-900 bg-primary text-white" : "border-border bg-card text-stone-600 hover:border-stone-300")}
            >
              {p.name}
            </button>
          ))}
        </div>
        <ol className="list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-stone-700" aria-label={`Steps for ${chosen.name}`}>
          {chosen.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        {chosen.code && snippet ? (
          <div className="space-y-2">
            <pre className="overflow-x-auto rounded-lg border border-border bg-stone-50 p-3 font-mono text-[12px] leading-relaxed text-stone-700">{chosen.code(snippet)}</pre>
            <CopyButton text={chosen.code(snippet)} label="Copy this version" />
          </div>
        ) : null}
      </div>

      <ConnectionStatus active={active} />

      <div className="space-y-1.5">
        <Label htmlFor="wiz-origins">Only these websites may use the chat (optional)</Label>
        <Textarea
          id="wiz-origins"
          rows={3}
          value={origins}
          disabled={!canManage}
          placeholder={"https://www.example.com\nhttps://example.com"}
          onChange={(e) => onOrigins(e.target.value)}
          className="font-mono text-[12.5px]"
          aria-invalid={parsed.invalid.length > 0}
        />
        {parsed.invalid.length > 0 ? (
          <p role="alert" className="text-[12.5px] text-red-600">
            “{parsed.invalid[0]}” isn&apos;t a website address. Use the full address, like https://www.example.com. A wrong entry would block your own site.
          </p>
        ) : (
          <p className="text-[12.5px] text-muted-foreground">One address per line. Leave empty to allow any website. Add the version with and without www if your site uses both.</p>
        )}
      </div>
    </div>
  )
}
