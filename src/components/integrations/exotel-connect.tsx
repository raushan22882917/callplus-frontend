"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Check, Copy, Phone } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { IntegrationCard } from "@/components/integrations/hub/integration-card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiConnectExotel, apiDeleteIntegration, apiGetExotelNumbers, apiNewExotelAddress, apiRegisterPhoneNumber, apiSetExotelOutbound, type ExotelSetup } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import type { Integration } from "@/lib/types/api"
import type { HealthResult } from "@/lib/api/connection-health"
import type { HubStatus } from "@/lib/integrations-hub"

type Region = "api.exotel.com" | "api.in.exotel.com"

/**
 * Exotel, the Indian phone carrier: connect it with your own Exotel details, then paste the private
 * address we give you into your Exotel flow. Calls to your Exotel number are then answered by your AI agent.
 */
export function ExotelConnect({ integration, status, verification }: { integration?: Integration; status?: HubStatus; verification?: HealthResult }) {
  const queryClient = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [setup, setSetup] = useState<ExotelSetup | null>(null)
  const [copied, setCopied] = useState(false)
  const [sid, setSid] = useState("")
  const [region, setRegion] = useState<Region>("api.exotel.com")
  const [apiKey, setApiKey] = useState("")
  const [apiToken, setApiToken] = useState("")
  const [outboundOpen, setOutboundOpen] = useState(false)
  const savedAppId = typeof integration?.config?.outbound_app_id === "string" ? integration.config.outbound_app_id : ""
  const [appId, setAppId] = useState("")

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["integrations"] })
    queryClient.invalidateQueries({ queryKey: ["connection-health"] })
  }
  const numbers = useQuery({
    queryKey: ["exotel-numbers"],
    queryFn: apiGetExotelNumbers,
    enabled: !!integration,
  })
  const useNumber = useMutation({
    mutationFn: (e164: string) => apiRegisterPhoneNumber({ e164_number: e164, provider: "exotel" }),
    onSuccess: (saved) => {
      toast.success("Number added", { description: `${saved.e164_number} will be answered here. Paste the stream address into that number's Exotel flow.` })
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] })
    },
    onError: (err) => toast.error("Couldn't add the number", { description: getApiErrorMessage(err) }),
  })

  const connect = useMutation({
    mutationFn: apiConnectExotel,
    onSuccess: (result) => {
      setFormOpen(false)
      setSid("")
      setApiKey("")
      setApiToken("")
      setSetup(result)
      refresh()
    },
    onError: (err) => toast.error("Couldn't connect Exotel", { description: getApiErrorMessage(err, "Please check the details and try again.") }),
  })

  const newAddress = useMutation({
    mutationFn: apiNewExotelAddress,
    onSuccess: (result) => {
      setSetup(result)
      refresh()
    },
    onError: (err) => toast.error("Couldn't make a new address", { description: getApiErrorMessage(err) }),
  })

  const saveOutbound = useMutation({
    mutationFn: apiSetExotelOutbound,
    onSuccess: () => {
      setOutboundOpen(false)
      toast.success("Outgoing calls are on", { description: "Pick your Exotel number under “Call from” when you place a call." })
      refresh()
    },
    onError: (err) => toast.error("Couldn't save the App ID", { description: getApiErrorMessage(err) }),
  })

  const disconnect = useMutation({
    mutationFn: () => apiDeleteIntegration("exotel"),
    onSuccess: () => {
      toast.success("Exotel disconnected")
      refresh()
    },
    onError: (err) => toast.error("Couldn't disconnect", { description: getApiErrorMessage(err) }),
  })

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Couldn't copy. Select the address and copy it by hand.")
    }
  }

  return (
    <>
      <IntegrationCard
        id="exotel"
        icon={Phone}
        tint="bg-sky-100 text-sky-700"
        name="Exotel (India)"
        tag="Indian phone numbers"
        status={status ?? (integration ? "unverified" : "available")}
        verification={verification}
        actions={
          <>
          {integration ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAppId(savedAppId)
                  setOutboundOpen(true)
                }}
                className="text-xs"
              >
                Outgoing calls
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={newAddress.isPending}
                onClick={() => {
                  if (confirm("Make a new stream address? The old one stops working, so you must paste the new one into your Exotel flow.")) {
                    newAddress.mutate()
                  }
                }}
                className="text-xs"
              >
                New stream address
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={disconnect.isPending}
                onClick={() => {
                  if (confirm("Disconnect Exotel? Calls to your Exotel numbers will stop being answered.")) disconnect.mutate()
                }}
                className="border-red-200 text-xs text-red-600 hover:bg-red-50"
              >
                Disconnect
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => setFormOpen(true)} className="bg-primary text-xs text-white hover:bg-primary/85">
              Connect Exotel
            </Button>
          )}
        </>
        }
      >
        <p className="text-[13px] leading-relaxed text-stone-600">
            Get a normal +91 number from Exotel and let your AI agent answer it. You keep your own Exotel account; we only need its API key and token.
          </p>
          {integration ? (
            <p className="mt-2 text-xs text-stone-500">
              Outgoing calls: {savedAppId ? <span className="font-medium text-stone-700">on (flow {savedAppId})</span> : "off. Add your flow's App ID to call from your Exotel number."}
            </p>
          ) : null}
          {integration && numbers.data?.numbers?.length ? (
            <div className="mt-3 space-y-2">
              <p className="text-[11px] font-medium text-stone-700">Numbers on this Exotel account</p>
              {numbers.data.numbers.map((n) => (
                <div key={n.e164} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-stone-800">{n.e164}</span>
                  <Button size="sm" variant="outline" className="text-xs" disabled={useNumber.isPending} onClick={() => useNumber.mutate(n.e164)}>
                    Use this number
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
      </IntegrationCard>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              connect.mutate({ account_sid: sid.trim(), api_key: apiKey.trim(), api_token: apiToken.trim(), subdomain: region })
            }}
          >
            <DialogHeader>
              <DialogTitle>Connect Exotel</DialogTitle>
              <DialogDescription>
                In Exotel, open <strong>Developer Settings → API Settings</strong>. The values below are on that page.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="exotel-sid">Account SID</Label>
                <Input id="exotel-sid" value={sid} onChange={(e) => setSid(e.target.value)} placeholder="e.g. mycompany1" autoComplete="off" required />
                <p className="text-xs text-stone-500">Shown at the top of API Settings.</p>
              </div>
              <div className="space-y-1.5">
                <Label>Region</Label>
                <div role="group" aria-label="Exotel region" className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs">
                  {(
                    [
                      ["api.exotel.com", "Singapore"],
                      ["api.in.exotel.com", "Mumbai"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={region === value}
                      onClick={() => setRegion(value)}
                      className={`rounded-md px-3 py-1.5 font-medium ${region === value ? "bg-primary text-white" : "text-stone-500"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-stone-500">Match “Account region” on the API Settings page.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exotel-key">API key</Label>
                <Input id="exotel-key" value={apiKey} onChange={(e) => setApiKey(e.target.value)} autoComplete="off" data-1p-ignore required />
                <p className="text-xs text-stone-500">The long “API key (username)” in the table. Press Create API key if there is none.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exotel-token">API token</Label>
                <Input id="exotel-token" type="password" value={apiToken} onChange={(e) => setApiToken(e.target.value)} autoComplete="new-password" data-1p-ignore required />
                <p className="text-xs text-stone-500">The “API token (password)”. Click the eye icon in Exotel to show it. It is stored encrypted.</p>
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={connect.isPending}>
                {connect.isPending ? "Checking with Exotel…" : "Connect"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={outboundOpen} onOpenChange={setOutboundOpen}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveOutbound.mutate(appId.trim())
            }}
          >
            <DialogHeader>
              <DialogTitle>Outgoing calls from Exotel</DialogTitle>
              <DialogDescription>
                Exotel rings your customer from your ExoPhone and, when they answer, runs your flow, so your AI agent talks to them. Use the flow that has the Voicebot step.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5 py-4">
              <Label htmlFor="exotel-app-id">Flow App ID</Label>
              <Input id="exotel-app-id" value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="e.g. 1367464" inputMode="numeric" autoComplete="off" required />
              <p className="text-xs text-stone-500">In Exotel, open App Bazaar → Installed Apps. The App ID column is next to your flow&apos;s name.</p>
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setOutboundOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveOutbound.isPending}>
                {saveOutbound.isPending ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={setup !== null} onOpenChange={(open) => !open && setSetup(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Last step: set up your Exotel flow</DialogTitle>
            <DialogDescription>Exotel is connected. Copy this private address now; it is not shown again (you can make a new one later).</DialogDescription>
          </DialogHeader>
          {setup ? (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-2 rounded-md border border-border bg-stone-50 p-2">
                <code className="min-w-0 flex-1 break-all text-xs text-stone-800">{setup.stream_url}</code>
                <Button type="button" size="sm" variant="outline" onClick={() => copy(setup.stream_url)} aria-label="Copy the stream address">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-stone-700">
                {setup.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="text-xs text-stone-500">Anyone with this address can send calls to your workspace, so keep it private.</p>
            </div>
          ) : null}
          <DialogFooter>
            <Button onClick={() => setSetup(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
