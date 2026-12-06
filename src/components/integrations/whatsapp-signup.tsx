"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { MessageSquare } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiWhatsAppEmbeddedSignup, apiWhatsAppSignupConfig } from "@/lib/api/oauth"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface FbLoginResponse {
  authResponse?: { code?: string } | null
}
interface FbSdk {
  init: (o: Record<string, unknown>) => void
  login: (cb: (r: FbLoginResponse) => void, o: Record<string, unknown>) => void
}
declare global {
  interface Window {
    FB?: FbSdk
    fbAsyncInit?: () => void
  }
}

function loadFacebookSdk(appId: string, version: string): Promise<FbSdk> {
  return new Promise((resolve, reject) => {
    if (window.FB) {
      resolve(window.FB)
      return
    }
    window.fbAsyncInit = () => {
      window.FB!.init({ appId, autoLogAppEvents: true, xfbml: false, version })
      resolve(window.FB!)
    }
    const script = document.createElement("script")
    script.src = "https://connect.facebook.net/en_US/sdk.js"
    script.async = true
    script.defer = true
    script.crossOrigin = "anonymous"
    script.onerror = () => reject(new Error("Could not load the Facebook SDK (blocked by the browser or an ad blocker?)"))
    document.body.appendChild(script)
  })
}

/** WhatsApp Embedded Signup: Meta's popup returns a code plus the new phone
 * number / WABA ids; the backend exchanges the code and stores the account
 * (token encrypted). Nothing is pasted by the user. */
export function useWhatsAppSignup(canManage: boolean) {
  const qc = useQueryClient()
  const config = useQuery({ queryKey: ["wa-signup-config"], queryFn: apiWhatsAppSignupConfig, enabled: canManage, retry: false })
  const [busy, setBusy] = useState(false)
  const [pin, setPin] = useState<string | null>(null)
  const session = useRef<{ phone_number_id?: string; waba_id?: string; event?: string; step?: string }>({})

  const finish = useMutation({
    mutationFn: apiWhatsAppEmbeddedSignup,
    onSuccess: (r) => {
      toast.success("WhatsApp connected", { description: r.display_phone_number })
      if (r.registration_pin) setPin(r.registration_pin)
      qc.invalidateQueries({ queryKey: ["whatsapp-accounts"] })
      qc.invalidateQueries({ queryKey: ["connection-health"] })
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
    onSettled: () => setBusy(false),
  })

  // Embedded Signup reports the chosen number/WABA by postMessage from Meta.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.facebook.com" && event.origin !== "https://web.facebook.com") return
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data
        if (data?.type !== "WA_EMBEDDED_SIGNUP") return
        // FINISH (new number), FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING (the number already
        // on their WhatsApp Business app), FINISH_ONLY_WABA (account made, no number yet).
        if (String(data.event || "").startsWith("FINISH")) {
          session.current = { phone_number_id: data.data?.phone_number_id, waba_id: data.data?.waba_id, event: data.event }
        } else if (data.event === "CANCEL") {
          session.current = { event: "CANCEL", step: data.data?.current_step }
        }
      } catch {
        /* not a JSON message */
      }
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [])

  const start = async () => {
    const cfg = config.data
    if (!cfg?.configured) return
    setBusy(true)
    session.current = {}
    try {
      const fb = await loadFacebookSdk(cfg.app_id, cfg.graph_api_version)
      fb.login(
        (response) => {
          const code = response.authResponse?.code
          if (!code) {
            toast.error("WhatsApp setup was closed before it finished", {
              description: "No problem: click Connect WhatsApp again whenever you're ready.",
            })
            setBusy(false)
            return
          }
          // The WA_EMBEDDED_SIGNUP message can arrive just after the login callback.
          const started = Date.now()
          const wait = () => {
            const { phone_number_id, waba_id, event } = session.current
            if (phone_number_id && waba_id) finish.mutate({ code, phone_number_id, waba_id })
            else if (event === "FINISH_ONLY_WABA" || (waba_id && !phone_number_id)) {
              toast.error("Your WhatsApp Business account was created, but no phone number was added", {
                description: "Click Connect WhatsApp again and add the phone number you want customers to message.",
              })
              setBusy(false)
            } else if (Date.now() - started > 8000) {
              toast.error("Meta didn't tell us which number you picked", { description: "Please click Connect WhatsApp and try once more." })
              setBusy(false)
            } else setTimeout(wait, 250)
          }
          wait()
        },
        {
          config_id: cfg.config_id,
          response_type: "code",
          override_default_response_type: true,
          extras: { setup: {}, featureType: "", sessionInfoVersion: "3" },
        }
      )
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start WhatsApp signup")
      setBusy(false)
    }
  }

  const ready = !!config.data?.configured
  return { config, ready, busy, pin, start }
}

export function WhatsAppSignupCard({ canManage }: { canManage: boolean }) {
  const { config, ready, busy, pin, start } = useWhatsAppSignup(canManage)
  const steps = [
    <>Click <strong className="font-medium text-foreground">Connect WhatsApp with Facebook</strong> and log in to Facebook.</>,
    <>Choose your business, or create one (just your business name and website).</>,
    <>Enter the phone number customers will message and type the code Meta sends by SMS or call.</>,
    <>Done: messages start arriving here. Nothing to copy or paste.</>,
  ]
  return (
    <Card className="border-border bg-card">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-500">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-[14px] font-medium text-foreground">
                WhatsApp Business
              </div>
              <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                Connect in about 5 minutes using your Facebook login and WhatsApp number.
              </p>
            </div>
          </div>
          {!config.isLoading && !ready ? (
            <Badge variant="secondary">Embedded Signup not enabled</Badge>
          ) : ready ? (
            <Badge variant="secondary" className="border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
              ~5 min setup
            </Badge>
          ) : null}
        </div>
        {ready && (
          <ol className="space-y-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
            {steps.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-border bg-muted/70 text-[11px] font-semibold text-foreground">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        )}
        {ready && (
          <p className="rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
            Tip: use a number that isn&apos;t on the regular WhatsApp app. If it&apos;s already on the WhatsApp Business app, Meta will offer to link it.
          </p>
        )}
        {pin && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300">
            Two-step verification PIN for this number: <code className="font-mono font-semibold">{pin}</code>. Save it now; it is not shown again.
          </p>
        )}
        {canManage && (
          <Button className="w-full sm:w-auto" onClick={start} disabled={!ready || busy}>
            {busy && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Connect WhatsApp with Facebook
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
