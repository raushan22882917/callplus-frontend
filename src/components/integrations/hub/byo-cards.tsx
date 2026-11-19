"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ExternalLink, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ModeSwitch } from "@/components/integrations/mode-switch"
import { IntegrationCard } from "@/components/integrations/hub/integration-card"
import { apiConnectSarvam, apiDeleteIntegration } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"
import type { Integration, ProviderModeState } from "@/lib/types/api"
import type { HealthResult } from "@/lib/api/connection-health"
import type { HubStatus } from "@/lib/integrations-hub"

const HelpLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--link)] hover:underline">
    {children} <ExternalLink className="h-3 w-3" aria-hidden />
  </a>
)

/** Sarvam: included in the plan, or your own key. */
export function SarvamCard({ integration, mode, status, verification, canManage }: { integration?: Integration; mode?: ProviderModeState; status: HubStatus; verification?: HealthResult; canManage: boolean }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [key, setKey] = useState("")
  const usingCallPlus = mode?.using === "managed"
  const usingOwn = mode?.using === "own"
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["integrations"] })
    qc.invalidateQueries({ queryKey: ["providers"] })
    qc.invalidateQueries({ queryKey: ["connection-health"] })
  }
  const connect = useMutation({
    mutationFn: apiConnectSarvam,
    onSuccess: () => {
      toast.success("Sarvam AI linked")
      refresh()
      setOpen(false)
      setKey("")
    },
    onError: (err: ApiErrorLike) => toast.error("Could not connect Sarvam AI", { description: getApiErrorMessage(err, "That key didn't work. Please check and try again.") }),
  })
  const disconnect = useMutation({
    mutationFn: () => apiDeleteIntegration("sarvam"),
    onSuccess: () => {
      toast.success("Sarvam AI disconnected")
      refresh()
    },
    onError: (err: ApiErrorLike) => toast.error("Could not disconnect", { description: getApiErrorMessage(err) }),
  })
  return (
    <>
      <IntegrationCard
        id="sarvam"
        icon={Sparkles}
        tint="bg-violet-100 text-violet-700"
        name="Sarvam AI"
        tag="Indian-language speech and replies"
        status={status}
        verification={verification}
        actions={
          !canManage ? null : integration ? (
            <Button variant="outline" size="sm" className="border-red-200 text-xs text-red-600 hover:bg-red-50" disabled={disconnect.isPending} onClick={() => confirm("Disconnect your Sarvam key?") && disconnect.mutate()}>
              Disconnect my key
            </Button>
          ) : (
            <Button size="sm" variant={usingCallPlus ? "outline" : "default"} className="text-xs" onClick={() => setOpen(true)}>
              {usingCallPlus ? "Use my own key" : "Add my key"}
            </Button>
          )
        }
      >
        <p>
          {usingCallPlus
            ? "Sarvam is already on. Each AI minute comes out of your plan or wallet. Add your own key only if you want Sarvam to bill you instead."
            : usingOwn
              ? "Your Sarvam key. You pay Sarvam, and CallPlus does not charge these AI minutes."
              : "Hears callers and speaks back in 22 Indian languages. Use CallPlus's, or bring your own key."}
        </p>
        {mode ? <ModeSwitch state={mode} /> : null}
        <HelpLink href="https://dashboard.sarvam.ai/">Get a key from the Sarvam dashboard</HelpLink>
      </IntegrationCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={(e) => { e.preventDefault(); connect.mutate({ api_key: key.trim() }) }}>
            <DialogHeader>
              <DialogTitle>Connect Sarvam AI</DialogTitle>
              <DialogDescription className="text-xs">
                {usingCallPlus
                  ? "Optional. If you save your own key, you pay Sarvam and CallPlus does not charge those minutes."
                  : "Your Sarvam API key. You pay Sarvam. CallPlus does not charge those AI minutes."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5 py-4">
              <Label htmlFor="sv-key" className="text-xs">API key *</Label>
              <Input id="sv-key" type="password" value={key} onChange={(e) => setKey(e.target.value)} className="font-mono text-xs" required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="text-xs" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" className="text-xs" disabled={connect.isPending}>{connect.isPending ? "Checking..." : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
