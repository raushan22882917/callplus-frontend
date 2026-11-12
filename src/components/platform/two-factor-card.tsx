"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"
import { Copy, KeyRound, ShieldCheck } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiTwoFactorDisable,
  apiTwoFactorEnroll,
  apiTwoFactorRecoveryCodes,
  apiTwoFactorStatus,
  apiTwoFactorVerify,
  type TwoFactorEnroll,
} from "@/lib/api/platform"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  return (
    <div className="space-y-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <KeyRound className="h-4 w-4" /> Save your recovery codes
      </div>
      <p className="text-xs text-muted-foreground">
        Each code works once if you lose your authenticator. They are shown only now.
      </p>
      <div className="grid grid-cols-2 gap-2 font-mono text-sm">
        {codes.map((c) => (
          <code key={c} className="rounded bg-muted px-2 py-1">
            {c}
          </code>
        ))}
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            navigator.clipboard.writeText(codes.join("\n"))
            toast.success("Recovery codes copied")
          }}
        >
          <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
        </Button>
        <Button size="sm" onClick={onDone}>
          I have saved them
        </Button>
      </div>
    </div>
  )
}

export function TwoFactorCard() {
  const qc = useQueryClient()
  const status = useQuery({ queryKey: ["2fa-status"], queryFn: apiTwoFactorStatus })
  const [enroll, setEnroll] = useState<TwoFactorEnroll | null>(null)
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [recovery, setRecovery] = useState<string[] | null>(null)
  const [mode, setMode] = useState<"idle" | "disable" | "regen">("idle")

  const refresh = () => qc.invalidateQueries({ queryKey: ["2fa-status"] })

  const enrollMutation = useMutation({
    mutationFn: apiTwoFactorEnroll,
    onSuccess: (data) => {
      setEnroll(data)
      setCode("")
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const verifyMutation = useMutation({
    mutationFn: () => apiTwoFactorVerify(code),
    onSuccess: (data) => {
      setRecovery(data.recovery_codes)
      setEnroll(null)
      setCode("")
      refresh()
      toast.success("Two-factor authentication enabled")
    },
    onError: (e) => toast.error(getApiErrorMessage(e, "Invalid code")),
  })
  const disableMutation = useMutation({
    mutationFn: () => apiTwoFactorDisable(password, code),
    onSuccess: () => {
      setMode("idle")
      setCode("")
      setPassword("")
      refresh()
      toast.success("Two-factor authentication disabled")
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const regenMutation = useMutation({
    mutationFn: () => apiTwoFactorRecoveryCodes(code),
    onSuccess: (data) => {
      setRecovery(data.recovery_codes)
      setMode("idle")
      setCode("")
      refresh()
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })

  const s = status.data

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4" /> Two-factor authentication
            </CardTitle>
            <CardDescription>
              Require a 6-digit code from an authenticator app (Google Authenticator, 1Password, Authy) at login.
              This applies to your own account.
            </CardDescription>
          </div>
          {s && <Badge variant={s.enabled ? "success" : "secondary"}>{s.enabled ? "Enabled" : "Off"}</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {status.isLoading && <Skeleton className="h-16 w-full" />}
        {status.isError && <p className="text-sm text-destructive">{getApiErrorMessage(status.error)}</p>}

        {recovery && <RecoveryCodes codes={recovery} onDone={() => setRecovery(null)} />}

        {s && !s.enabled && !enroll && (
          <Button onClick={() => enrollMutation.mutate()} disabled={enrollMutation.isPending}>
            {enrollMutation.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
            Set up authenticator
          </Button>
        )}

        {enroll && (
          <div className="space-y-4 rounded-lg border p-4">
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="w-fit rounded-lg bg-card p-3">
                <QRCodeSVG value={enroll.otpauth_uri} size={160} />
              </div>
              <div className="space-y-2 text-sm">
                <p>Scan the QR code, or enter this secret manually:</p>
                <code className="block break-all rounded bg-muted px-2 py-1 font-mono text-xs">{enroll.secret}</code>
                <p className="break-all text-xs text-muted-foreground">{enroll.otpauth_uri}</p>
              </div>
            </div>
            <div className="flex max-w-sm items-end gap-2">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="totp-verify">Enter the 6-digit code to confirm</Label>
                <Input
                  id="totp-verify"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                />
              </div>
              <Button onClick={() => verifyMutation.mutate()} disabled={code.length !== 6 || verifyMutation.isPending}>
                {verifyMutation.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
                Verify
              </Button>
            </div>
          </div>
        )}

        {s?.enabled && mode === "idle" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {s.recovery_codes_remaining} recovery code{s.recovery_codes_remaining === 1 ? "" : "s"} left
            </span>
            <Button size="sm" variant="outline" onClick={() => setMode("regen")}>
              Regenerate recovery codes
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setMode("disable")}>
              Disable
            </Button>
          </div>
        )}

        {s?.enabled && mode !== "idle" && (
          <div className="max-w-sm space-y-3 rounded-lg border p-4">
            {mode === "disable" && (
              <div className="space-y-1.5">
                <Label htmlFor="tfa-password">Current password</Label>
                <Input id="tfa-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="tfa-code">Authenticator or recovery code</Label>
              <Input id="tfa-code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={mode === "disable" ? "destructive" : "default"}
                disabled={!code || (mode === "disable" && !password) || disableMutation.isPending || regenMutation.isPending}
                onClick={() => (mode === "disable" ? disableMutation.mutate() : regenMutation.mutate())}
              >
                {mode === "disable" ? "Disable 2FA" : "Generate new codes"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setMode("idle")}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
