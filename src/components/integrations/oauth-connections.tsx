"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  OAUTH_ERROR_MESSAGES,
  OAUTH_OPTION_LABELS,
  SLACK_EVENT_OPTIONS,
  apiOAuthAuthorize,
  apiOAuthConnectToken,
  apiOAuthDisconnect,
  apiOAuthProviders,
  apiOAuthResources,
  apiOAuthSelect,
  type OAuthProvider,
  type OAuthProviderKey,
} from "@/lib/api/oauth"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"

export const PICK_LABEL: Record<string, string> = {
  calendars: "Choose calendar",
  channels: "Choose channel",
}
const PICK_PROMPT: Record<string, string> = {
  calendars: "Pick a calendar to use for appointments",
  channels: "Pick a Slack channel for notifications",
}

function daysUntil(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)
}

export function OAuthStatusBadge({ p }: { p: OAuthProvider }) {
  if (!p.configured && !p.connected) return <Badge variant="secondary">Not configured on this platform</Badge>
  if (!p.connected) return <Badge variant="outline">Not connected</Badge>
  if (p.needs_reconnect) return <Badge variant="destructive">Needs reconnect</Badge>
  if (p.status === "error") return <Badge variant="warning">Temporary error</Badge>
  return <Badge variant="success">Connected{p.account_email || p.account_label ? ` as ${p.account_email || p.account_label}` : ""}</Badge>
}

export function ExpiryNote({ p }: { p: OAuthProvider }) {
  if (!p.connected || p.needs_reconnect || p.auto_refresh || !p.expires_at) return null
  const days = daysUntil(p.expires_at)
  return (
    <span className={days <= 7 ? "text-amber-700" : "text-muted-foreground"}>
      {days <= 0 ? "Access expired" : `Access expires ${formatDate(p.expires_at)} (${days}d): reconnect before then`}
    </span>
  )
}

export function SelectionSummary({ p }: { p: OAuthProvider }) {
  const s = p.selected
  if (!p.connected || !p.resources_kind || p.needs_reconnect) return null
  if (!s || !(s.calendar_id || s.channel_id)) {
    return <span className="text-amber-700">{PICK_PROMPT[p.resources_kind]}</span>
  }
  if (p.resources_kind === "calendars") {
    return (
      <span className="text-muted-foreground">
        Calendar: {s.calendar_name ?? s.calendar_id}
        {s.block_busy ? " · hides slots when you are busy" : ""}
      </span>
    )
  }
  return (
    <span className="text-muted-foreground">
      {s.channel_name} · {(s.events ?? []).join(", ") || "default events"}
    </span>
  )
}

export function ResourcePicker({
  provider,
  open,
  onClose,
}: {
  provider: OAuthProvider | null
  open: boolean
  onClose: () => void
}) {
  const qc = useQueryClient()
  const key = provider?.provider
  const resources = useQuery({
    queryKey: ["oauth-resources", key],
    queryFn: () => apiOAuthResources(key!),
    enabled: open && !!key,
    retry: false,
  })
  const [choice, setChoice] = useState<string | null>(null)
  const [blockBusy, setBlockBusy] = useState(false)
  const [events, setEvents] = useState<string[]>(["ticket.created", "sla.breached"])
  const seeded = useRef<string | null>(null)

  // Seed once per opening, from what is already selected.
  useEffect(() => {
    if (!open || !provider) {
      seeded.current = null
      return
    }
    if (seeded.current === provider.provider) return
    seeded.current = provider.provider
    const s = provider.selected
    setChoice(s?.calendar_id ?? s?.channel_id ?? null)
    setBlockBusy(!!s?.block_busy)
    setEvents(s?.events ?? ["ticket.created", "sla.breached"])
  }, [open, provider])

  const items = resources.data?.items ?? []

  const save = useMutation({
    mutationFn: () => {
      if (!key) throw new Error("No provider")
      if (key === "slack") return apiOAuthSelect(key, { resource_id: choice ?? undefined, events })
      return apiOAuthSelect(key, { resource_id: choice ?? undefined, block_busy: blockBusy })
    },
    onSuccess: () => {
      toast.success(`${provider?.label} settings saved`)
      qc.invalidateQueries({ queryKey: ["oauth-providers"] })
      qc.invalidateQueries({ queryKey: ["channel-settings"] })
      onClose()
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })

  const kind = provider?.resources_kind
  const canSave = !!choice

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{kind ? PICK_LABEL[kind] : "Choose"} for {provider?.label}</DialogTitle>
          <DialogDescription>{kind ? PICK_PROMPT[kind] : ""}</DialogDescription>
        </DialogHeader>

        {resources.isLoading && <Skeleton className="h-24 w-full" />}
        {resources.isError && <p className="text-sm text-destructive">{getApiErrorMessage(resources.error)}</p>}
        {resources.data && items.length === 0 && (
          <p className="text-sm text-muted-foreground">Nothing available to choose.</p>
        )}
        <div className="space-y-1.5" role="radiogroup" aria-label="Available options">
          {items.map((item) => (
            <label
              key={item.id}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${choice === item.id ? "border-primary bg-primary/5" : ""}`}
            >
              <input
                type="radio"
                name="oauth-resource"
                className="mt-1 h-4 w-4"
                checked={choice === item.id}
                onChange={() => setChoice(item.id)}
              />
              <span className="min-w-0">
                <span className="font-medium">{item.name}</span>
                {item.primary && <Badge variant="outline" className="ml-2">primary</Badge>}
                <span className="block text-xs text-muted-foreground">{item.detail}</span>
              </span>
            </label>
          ))}
        </div>

        {kind === "calendars" && (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4" checked={blockBusy} onChange={(e) => setBlockBusy(e.target.checked)} />
            Hide appointment slots when this calendar shows me as busy
          </label>
        )}
        {kind === "channels" && (
          <div className="space-y-1.5">
            <Label>Post when</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {SLACK_EVENT_OPTIONS.map((ev) => (
                <label key={ev.value} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={events.includes(ev.value)}
                    onChange={() => setEvents((prev) => (prev.includes(ev.value) ? prev.filter((x) => x !== ev.value) : [...prev, ev.value]))}
                  />
                  {ev.label}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">For a private channel, invite the app first with /invite.</p>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate()} disabled={!canSave || save.isPending}>
            {save.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Paste an API token instead of signing in. The server checks it with the provider and keeps it encrypted. */
export function TokenDialog({ provider, onClose }: { provider: OAuthProvider | null; onClose: () => void }) {
  const qc = useQueryClient()
  const [token, setToken] = useState("")
  const [shop, setShop] = useState("")
  const connect = useMutation({
    mutationFn: () => apiOAuthConnectToken(provider!.provider, { token: token.trim(), shop: shop.trim() || undefined }),
    onSuccess: (r) => {
      toast.success(`${provider?.label} connected`, { description: r.account_label ?? undefined })
      setToken("")
      setShop("")
      qc.invalidateQueries({ queryKey: ["oauth-providers"] })
      qc.invalidateQueries({ queryKey: ["connection-health"] })
      qc.invalidateQueries({ queryKey: ["connectors"] })
      onClose()
    },
    onError: (e) => toast.error(`Could not connect ${provider?.label}`, { description: getApiErrorMessage(e) }),
  })
  const close = () => {
    setToken("")
    setShop("")
    onClose()
  }
  const ready = token.trim().length >= 8 && (!provider?.requires_shop || shop.trim().length > 0)
  return (
    <Dialog open={!!provider} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); if (ready) connect.mutate() }}>
          <DialogHeader>
            <DialogTitle>Connect {provider?.label} with an API token</DialogTitle>
            <DialogDescription className="text-xs">
              {provider?.token_steps}{" "}
              {provider?.token_url ? (
                <a href={provider.token_url} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--link)] hover:underline">
                  Open the guide
                </a>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {provider?.requires_shop ? (
              <div className="space-y-1.5">
                <Label htmlFor="tok-shop" className="text-xs">Store domain *</Label>
                <Input id="tok-shop" value={shop} onChange={(e) => setShop(e.target.value)} placeholder="your-store.myshopify.com" autoComplete="off" />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="tok-value" className="text-xs">{provider?.token_label ?? "API token"} *</Label>
              <Input id="tok-value" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder={provider?.token_placeholder ?? ""} className="font-mono text-xs" autoComplete="off" required />
              <p className="text-[11.5px] text-muted-foreground">We check it with {provider?.label} before saving. It is stored encrypted and never shown again.</p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="text-xs" onClick={close}>Cancel</Button>
            <Button type="submit" className="text-xs" disabled={!ready || connect.isPending}>
              {connect.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              {connect.isPending ? "Checking..." : "Connect"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ConnectDialog({
  provider,
  onClose,
  onStart,
  starting,
}: {
  provider: OAuthProvider | null
  onClose: () => void
  onStart: (opts: { options: string[]; shop?: string }) => void
  starting: boolean
}) {
  const [shop, setShop] = useState("")
  const [options, setOptions] = useState<string[]>([])
  const needs = provider && (provider.requires_shop || provider.options.length > 0)
  return (
    <Dialog open={!!needs} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect {provider?.label}</DialogTitle>
          <DialogDescription>You will be sent to {provider?.label} to approve access, then brought back here.</DialogDescription>
        </DialogHeader>
        {provider?.requires_shop && (
          <div className="space-y-1.5">
            <Label htmlFor="oauth-shop">Store domain</Label>
            <Input id="oauth-shop" placeholder="your-store.myshopify.com" value={shop} onChange={(e) => setShop(e.target.value)} autoFocus />
          </div>
        )}
        {provider?.options.map((o) => (
          <label key={o} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={options.includes(o)}
              onChange={() => setOptions((prev) => (prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o]))}
            />
            {OAUTH_OPTION_LABELS[o] ?? o}
          </label>
        ))}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onStart({ options, shop: shop.trim() || undefined })} disabled={starting || (!!provider?.requires_shop && !shop.trim())}>
            {starting && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
            Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Everything the OAuth side of the integrations hub needs: the provider list, coming back from a provider's consent
 * screen (?connected= / ?error=), starting and ending a connection, and the two dialogs. The hub draws the cards.
 */
export function useOAuthHub() {
  const qc = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("integrations.manage") || s.hasPermission("settings.manage"))
  const providers = useQuery({ queryKey: ["oauth-providers"], queryFn: apiOAuthProviders })
  const [connecting, setConnecting] = useState<OAuthProvider | null>(null)
  const [tokenFor, setTokenFor] = useState<OAuthProvider | null>(null)
  const [picking, setPicking] = useState<OAuthProviderKey | null>(null)
  const [pendingPick, setPendingPick] = useState<OAuthProviderKey | null>(null)
  const handledReturn = useRef(false)

  // Land back from the provider: /integrations?connected=google or ?error=...
  useEffect(() => {
    if (handledReturn.current) return
    handledReturn.current = true
    const params = new URLSearchParams(window.location.search)
    const connected = params.get("connected")
    const error = params.get("error")
    if (!connected && !error) return
    if (connected) {
      toast.success(`${connected.charAt(0).toUpperCase()}${connected.slice(1)} connected`)
      setPendingPick(connected as OAuthProviderKey)
    } else if (error) {
      toast.error(OAUTH_ERROR_MESSAGES[error] ?? params.get("error_description") ?? "Could not connect")
    }
    for (const k of ["connected", "error", "error_description", "provider"]) params.delete(k)
    const rest = params.toString()
    window.history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : ""))
    qc.invalidateQueries({ queryKey: ["oauth-providers"] })
    qc.invalidateQueries({ queryKey: ["connection-health"] })
  }, [qc])

  // After a successful connect, jump straight to the resource picker if there is one.
  useEffect(() => {
    if (!pendingPick || !providers.data) return
    const p = providers.data.find((x) => x.provider === pendingPick)
    if (p?.connected && p.resources_kind) setPicking(pendingPick)
    setPendingPick(null)
  }, [pendingPick, providers.data])

  const authorize = useMutation({
    mutationFn: ({ provider, ...body }: { provider: OAuthProviderKey; options?: string[]; shop?: string }) =>
      apiOAuthAuthorize(provider, body),
    onSuccess: (r) => {
      window.location.href = r.authorization_url
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const disconnect = useMutation({
    mutationFn: apiOAuthDisconnect,
    onSuccess: () => {
      toast.success("Disconnected")
      qc.invalidateQueries({ queryKey: ["oauth-providers"] })
      qc.invalidateQueries({ queryKey: ["channel-settings"] })
      qc.invalidateQueries({ queryKey: ["connectors"] })
      qc.invalidateQueries({ queryKey: ["connection-health"] })
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })

  const begin = (p: OAuthProvider) => {
    if (p.requires_shop || p.options.length > 0) setConnecting(p)
    else authorize.mutate({ provider: p.provider })
  }
  const pickingProvider = providers.data?.find((p) => p.provider === picking) ?? null

  const dialogs = (
    <>
      <ConnectDialog
        provider={connecting}
        onClose={() => setConnecting(null)}
        starting={authorize.isPending}
        onStart={(o) => connecting && authorize.mutate({ provider: connecting.provider, ...o })}
      />
      <ResourcePicker provider={pickingProvider} open={!!pickingProvider} onClose={() => setPicking(null)} />
      <TokenDialog provider={tokenFor} onClose={() => setTokenFor(null)} />
    </>
  )

  return { providers, canManage, begin, authorize, disconnect, setPicking, openToken: setTokenFor, dialogs }
}

export type OAuthHub = ReturnType<typeof useOAuthHub>
