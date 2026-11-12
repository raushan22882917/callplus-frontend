"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Building2, ArrowRight, ShieldCheck } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { apiGetMe, apiGetTenantMe } from "@/lib/api/endpoints"
import { apiSsoStatus, platformLogin } from "@/lib/api/platform"
import { apiOAuthLoginProviders, oauthLoginUrl } from "@/lib/api/oauth"
import { useAuthStore } from "@/lib/stores/auth-store"
import { API_BASE_URL, getApiErrorMessage } from "@/lib/api/client"
import { TenantMembershipInfo } from "@/lib/types/api"

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  tenant_slug: z.string().optional(),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const setTokens = useAuthStore((state) => state.setTokens)
  const setCurrentUser = useAuthStore((state) => state.setCurrentUser)
  const setCurrentTenant = useAuthStore((state) => state.setCurrentTenant)

  const [isLoading, setIsLoading] = React.useState(false)
  const [tenantsToSelect, setTenantsToSelect] = React.useState<TenantMembershipInfo[]>([])
  const [isTenantPickerOpen, setIsTenantPickerOpen] = React.useState(false)
  const [needs2fa, setNeeds2fa] = React.useState(false)
  const [totpCode, setTotpCode] = React.useState("")
  const [oauthProviders, setOauthProviders] = React.useState<Array<"google" | "microsoft">>([])

  // Only offer "Sign in with ..." for providers the platform has configured.
  React.useEffect(() => {
    apiOAuthLoginProviders()
      .then(setOauthProviders)
      .catch(() => setOauthProviders([]))
  }, [])

  // The SSO callback sends failures back here as ?sso_error=...
  React.useEffect(() => {
    const err = new URLSearchParams(window.location.search).get("sso_error")
    if (err) toast.error(err)
  }, [])

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  const completeLogin = async (tokens: { access_token: string; refresh_token: string; token_type: string }) => {
    setTokens(tokens)
    try {
      const [user, tenant] = await Promise.all([apiGetMe(), apiGetTenantMe()])
      setCurrentUser(user)
      setCurrentTenant(tenant)
      toast.success(`Welcome back, ${user.full_name}!`)
      router.push("/dashboard")
    } catch {
      // Even if me call throws, tokens are set
      router.push("/dashboard")
    }
  }

  const onSubmit = async (values: LoginFormValues) => {
    setIsLoading(true)
    try {
      const res = await platformLogin({
        email: values.email,
        password: values.password,
        tenant_slug: values.tenant_slug || null,
        totp_code: needs2fa ? totpCode.trim() : null,
      })

      if (res.requires_2fa) {
        setNeeds2fa(true)
        toast.info("Enter the 6-digit code from your authenticator app")
        setIsLoading(false)
        return
      }

      if (res.requires_tenant_selection && res.tenants?.length) {
        setTenantsToSelect(res.tenants)
        setIsTenantPickerOpen(true)
        setIsLoading(false)
        return
      }

      if (res.tokens) {
        await completeLogin(res.tokens)
      } else {
        toast.error("Unable to authenticate. Please try again.")
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Login failed. Check your credentials."))
    } finally {
      setIsLoading(false)
    }
  }

  const handleSelectTenant = async (tenantSlug: string) => {
    setIsLoading(true)
    try {
      const values = getValues()
      const res = await platformLogin({
        email: values.email,
        password: values.password,
        tenant_slug: tenantSlug,
        totp_code: needs2fa ? totpCode.trim() : null,
      })

      if (res.tokens) {
        setIsTenantPickerOpen(false)
        await completeLogin(res.tokens)
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to switch into tenant."))
    } finally {
      setIsLoading(false)
    }
  }

  const handleSso = async () => {
    const slug = getValues("tenant_slug")?.trim()
    if (!slug) {
      toast.error("Enter your workspace slug to sign in with SSO")
      return
    }
    try {
      const { enabled } = await apiSsoStatus(slug)
      if (!enabled) {
        toast.error("Single sign-on is not configured for this workspace")
        return
      }
      window.location.href = `${API_BASE_URL}/platform/sso/${encodeURIComponent(slug)}/login`
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not start SSO sign-in"))
    }
  }

  const handleOAuth = (provider: "google" | "microsoft") => {
    // Only existing users can sign in this way; the workspace slug disambiguates
    // an email that belongs to several workspaces.
    window.location.href = oauthLoginUrl(provider, getValues("tenant_slug")?.trim() || undefined)
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em]">Welcome back</h1>
        <p className="text-[14.5px] text-muted-foreground">Sign in to your workspace to see your calls, tickets and agents.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            placeholder="name@company.com"
            autoComplete="email"
            disabled={isLoading}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            disabled={isLoading}
            {...register("password")}
          />
          {errors.password && (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="tenant_slug">
            Workspace <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="tenant_slug"
            placeholder="e.g. acme"
            disabled={isLoading}
            {...register("tenant_slug")}
          />
        </div>

        {needs2fa && (
          <div className="space-y-2">
            <Label htmlFor="totp_code">Authentication code</Label>
            <Input
              id="totp_code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456 or a recovery code"
              autoFocus
              disabled={isLoading}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
            />
          </div>
        )}

        <Button type="submit" className="h-10 w-full gap-2" disabled={isLoading || (needs2fa && !totpCode.trim())}>
          {isLoading ? (
            <>
              <Spinner className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      {oauthProviders.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or continue with
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className={`grid gap-2 ${oauthProviders.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {oauthProviders.includes("google") && (
              <Button type="button" variant="outline" onClick={() => handleOAuth("google")} disabled={isLoading}>
                <svg aria-hidden viewBox="0 0 24 24" className="mr-2 h-4 w-4">
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9Z" />
                  <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
                  <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11l4-3.1Z" />
                  <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
                </svg>
                Google
              </Button>
            )}
            {oauthProviders.includes("microsoft") && (
              <Button type="button" variant="outline" onClick={() => handleOAuth("microsoft")} disabled={isLoading}>
                <svg aria-hidden viewBox="0 0 23 23" className="mr-2 h-4 w-4">
                  <path fill="#F25022" d="M1 1h10v10H1z" />
                  <path fill="#7FBA00" d="M12 1h10v10H12z" />
                  <path fill="#00A4EF" d="M1 12h10v10H1z" />
                  <path fill="#FFB900" d="M12 12h10v10H12z" />
                </svg>
                Microsoft
              </Button>
            )}
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            Works for existing users only. Ask your workspace admin to invite you first.
          </p>
        </div>
      )}

      <Button type="button" variant="outline" className="h-10 w-full" onClick={handleSso} disabled={isLoading}>
        Continue with SSO
      </Button>

      <div className="text-sm text-muted-foreground">
        New to CallPlus?{" "}
        <Link
          href="/signup"
          className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
        >
          Create a free workspace
        </Link>
      </div>

      {/* Multi-Tenant Picker Dialog */}
      <Dialog open={isTenantPickerOpen} onOpenChange={setIsTenantPickerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              Select Workspace
            </DialogTitle>
            <DialogDescription>
              Your user belongs to multiple organizations. Pick which workspace you want to enter.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 pt-2 max-h-72 overflow-y-auto">
            {tenantsToSelect.map((tenant) => (
              <button
                key={tenant.tenant_id}
                type="button"
                onClick={() => handleSelectTenant(tenant.tenant_slug)}
                disabled={isLoading}
                className="w-full flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/60 transition-colors text-left group disabled:opacity-50"
              >
                <div className="space-y-1">
                  <div className="font-medium text-sm text-foreground flex items-center gap-2">
                    {tenant.tenant_name}
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {tenant.tenant_slug}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <ShieldCheck className="w-3 h-3 text-emerald-500" />
                    Role: <span className="font-semibold text-foreground/80">{tenant.role_name}</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
