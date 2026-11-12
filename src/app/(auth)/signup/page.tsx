"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ArrowRight } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { OAuthButtons } from "@/components/auth/oauth-buttons"
import type { LoginProvider } from "@/components/auth/oauth-buttons"
import { apiOAuthLoginProviders, oauthSignupUrl } from "@/lib/api/oauth"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiSignup, apiGetMe, apiGetTenantMe } from "@/lib/api/endpoints"
import { useAuthStore } from "@/lib/stores/auth-store"
import { getApiErrorMessage } from "@/lib/api/client"

const signupSchema = z.object({
  company_name: z.string().min(2, "Company name must be at least 2 characters"),
  tenant_slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .regex(/^[a-z0-9-]+$/, "Only lowercase letters, numbers, and hyphens allowed"),
  full_name: z.string().min(2, "Your full name is required"),
  email: z.string().email("Please enter a valid work email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

type SignupFormValues = z.infer<typeof signupSchema>

export default function SignupPage() {
  const router = useRouter()
  const setTokens = useAuthStore((state) => state.setTokens)
  const setCurrentUser = useAuthStore((state) => state.setCurrentUser)
  const setCurrentTenant = useAuthStore((state) => state.setCurrentTenant)

  const [isLoading, setIsLoading] = React.useState(false)
  const [oauthProviders, setOauthProviders] = React.useState<LoginProvider[]>([])

  // Only offer "Continue with ..." for providers the platform has switched on.
  React.useEffect(() => {
    apiOAuthLoginProviders()
      .then(setOauthProviders)
      .catch(() => setOauthProviders([]))
  }, [])

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      company_name: "",
      tenant_slug: "",
      full_name: "",
      email: "",
      password: "",
    },
  })

  // Auto-generate slug when company_name changes if user hasn't typed custom slug
  const companyName = watch("company_name")
  React.useEffect(() => {
    if (companyName) {
      const generated = companyName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
      setValue("tenant_slug", generated, { shouldValidate: true })
    }
  }, [companyName, setValue])

  const onSubmit = async (values: SignupFormValues) => {
    setIsLoading(true)
    try {
      const tokens = await apiSignup(values)
      setTokens(tokens)

      try {
        const [user, tenant] = await Promise.all([apiGetMe(), apiGetTenantMe()])
        setCurrentUser(user)
        setCurrentTenant(tenant)
      } catch {
        // me call fallback
      }

      toast.success("Workspace created successfully!")
      router.push("/dashboard")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to create tenant account."))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[11.5px] font-medium text-emerald-700 ring-1 ring-emerald-200">
          <span className="lp-led" />
          Free plan: 10 AI call minutes, no card
        </p>
        <h1 className="pt-2">Create your workspace</h1>
        <p className="text-[14.5px] text-muted-foreground">Set up your AI voice agents and support in a few minutes.</p>
      </div>

      {oauthProviders.length > 0 && (
        <div className="space-y-3">
          <OAuthButtons providers={oauthProviders} onPick={(provider) => { window.location.href = oauthSignupUrl(provider, companyName) }} disabled={isLoading} />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or sign up with email
            <span className="h-px flex-1 bg-border" />
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="company_name">Company name</Label>
          <Input
            id="company_name"
            placeholder="Acme Support Inc"
            disabled={isLoading}
            {...register("company_name")}
          />
          {errors.company_name && (
            <p className="text-xs text-destructive">{errors.company_name.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="tenant_slug">Workspace address</Label>
          <Input
            id="tenant_slug"
            placeholder="acme-support"
            disabled={isLoading}
            {...register("tenant_slug")}
          />
          <p className="text-[12px] text-muted-foreground">You can use this to pick your workspace when signing in.</p>
          {errors.tenant_slug && (
            <p className="text-xs text-destructive">{errors.tenant_slug.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="full_name">Your name</Label>
          <Input
            id="full_name"
            placeholder="Jane Doe"
            disabled={isLoading}
            {...register("full_name")}
          />
          {errors.full_name && (
            <p className="text-xs text-destructive">{errors.full_name.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            placeholder="jane@acme.com"
            autoComplete="email"
            disabled={isLoading}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="At least 8 characters"
            autoComplete="new-password"
            disabled={isLoading}
            {...register("password")}
          />
          {errors.password && (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          )}
        </div>

        <Button type="submit" className="mt-2 h-10 w-full gap-2" disabled={isLoading}>
          {isLoading ? (
            <>
              <Spinner className="h-4 w-4 animate-spin" />
              Creating workspace...
            </>
          ) : (
            <>
              Create workspace
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <div className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
        >
          Sign in
        </Link>
      </div>
    </div>
  )
}
