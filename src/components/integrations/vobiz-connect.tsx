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
import { apiConnectVobiz, apiDeleteIntegration, apiGetVobizNumbers, apiNewVobizAddress, apiRegisterPhoneNumber, type VobizSetup } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import type { Integration } from "@/lib/types/api"
import type { HealthResult } from "@/lib/api/connection-health"
import type { HubStatus } from "@/lib/integrations-hub"

export function VobizConnect({ integration, status, verification }: { integration?: Integration; status?: HubStatus; verification?: HealthResult }) {
  const queryClient = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [setup, setSetup] = useState<VobizSetup | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [authId, setAuthId] = useState("")
  const [authToken, setAuthToken] = useState("")

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["integrations"] })
    queryClient.invalidateQueries({ queryKey: ["connection-health"] })
  }

  const numbers = useQuery({
    queryKey: ["vobiz-numbers"],
    queryFn: apiGetVobizNumbers,
    enabled: !!integration,
  })

  const useNumber = useMutation({
    mutationFn: (e164: string) => apiRegisterPhoneNumber({ e164_number: e164, provider: "vobiz" }),
    onSuccess: (saved) => {
      toast.success("Number added", { description: `${saved.e164_number} is ready for AI calls.` })
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] })
    },
    onError: (err) => toast.error("Couldn't add the number", { description: getApiErrorMessage(err) }),
  })

  const connect = useMutation({
    mutationFn: apiConnectVobiz,
    onSuccess: (result) => {
      setFormOpen(false)
      setAuthId("")
      setAuthToken("")
      setSetup(result)
      refresh()
    },
    onError: (err) => toast.error("Couldn't connect Vobiz", { description: getApiErrorMessage(err, "Please check your Auth ID and Auth Token.") }),
  })

  const newAddress = useMutation({
    mutationFn: apiNewVobizAddress,
    onSuccess: (result) => {
      setSetup(result)
      refresh()
    },
    onError: (err) => toast.error("Couldn't make a new address", { description: getApiErrorMessage(err) }),
  })

  const disconnect = useMutation({
    mutationFn: () => apiDeleteIntegration("vobiz"),
    onSuccess: () => {
      toast.success("Vobiz disconnected")
      refresh()
    },
    onError: (err) => toast.error("Couldn't disconnect Vobiz", { description: getApiErrorMessage(err) }),
  })

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1500)
  }

  const cardStatus: HubStatus = status ?? (integration ? "connected" : "available")
  const savedAuthId = typeof integration?.config?.auth_id === "string" ? integration.config.auth_id : ""

  return (
    <>
      <IntegrationCard
        id="vobiz"
        icon={Phone}
        tint="bg-emerald-100 text-emerald-700"
        name="Vobiz (India)"
        tag="Indian +91 phone carrier"
        status={cardStatus}
        verification={verification}
        actions={
          integration ? (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="text-xs" onClick={() => setFormOpen(true)}>
                Update keys
              </Button>
              <Button size="sm" variant="outline" className="text-xs" disabled={newAddress.isPending} onClick={() => newAddress.mutate()}>
                New webhook URL
              </Button>
              <Button size="sm" variant="ghost" className="text-xs text-red-600 hover:bg-red-50" disabled={disconnect.isPending} onClick={() => disconnect.mutate()}>
                Disconnect
              </Button>
            </div>
          ) : (
            <Button size="sm" className="text-xs" onClick={() => setFormOpen(true)}>
              Connect Vobiz
            </Button>
          )
        }
      >
        {integration ? (
          <div className="space-y-2">
            <p>Connected Auth ID: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{savedAuthId}</code></p>
            {numbers.data?.numbers?.length ? (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-medium text-foreground">Numbers in your Vobiz account:</p>
                <div className="flex flex-wrap gap-1.5">
                  {numbers.data.numbers.map((n) => (
                    <Button key={n.e164} size="sm" variant="outline" className="h-7 text-xs" disabled={useNumber.isPending} onClick={() => useNumber.mutate(n.e164)}>
                      + Use {n.e164}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <p>Connect your Vobiz account (console.vobiz.ai) using your Auth ID and Auth Token to answer and place Indian +91 AI calls.</p>
        )}
      </IntegrationCard>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect Vobiz</DialogTitle>
            <DialogDescription>Copy your Auth ID and Auth Token from console.vobiz.ai → API Settings.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              connect.mutate({ auth_id: authId.trim(), auth_token: authToken.trim() })
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="vb-auth-id">Auth ID</Label>
              <Input id="vb-auth-id" placeholder="MA_XXXXXXXX" value={authId} onChange={(e) => setAuthId(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vb-auth-token">Auth Token</Label>
              <Input id="vb-auth-token" type="password" placeholder="Your Vobiz Auth Token" value={authToken} onChange={(e) => setAuthToken(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={connect.isPending}>{connect.isPending ? "Checking..." : "Save & Connect"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!setup} onOpenChange={(o) => !o && setSetup(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Vobiz Application Setup</DialogTitle>
            <DialogDescription>Paste this Answer URL into your Vobiz Application (Method: POST).</DialogDescription>
          </DialogHeader>
          {setup ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Answer URL (POST)</Label>
                <div className="flex gap-2">
                  <Input readOnly value={setup.answer_url} className="font-mono text-xs" />
                  <Button type="button" size="icon" variant="outline" onClick={() => copyText("answer", setup.answer_url)}>
                    {copiedKey === "answer" ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Direct WebSocket Stream URL</Label>
                <div className="flex gap-2">
                  <Input readOnly value={setup.stream_url} className="font-mono text-xs" />
                  <Button type="button" size="icon" variant="outline" onClick={() => copyText("stream", setup.stream_url)}>
                    {copiedKey === "stream" ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <ol className="list-decimal space-y-1 pl-4 text-xs text-muted-foreground">
                {setup.steps.map((step, i) => <li key={i}>{step}</li>)}
              </ol>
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
