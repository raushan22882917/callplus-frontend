"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Spinner } from "@/components/ui/spinner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiResetPassword } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"

const schema = z.object({
  token: z.string().min(1, "Reset token is required"),
  new_password: z.string().min(8, "Password must be at least 8 characters"),
})

type FormValues = z.infer<typeof schema>

function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tokenFromUrl = searchParams.get("token") || ""

  const [isLoading, setIsLoading] = React.useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      token: tokenFromUrl,
      new_password: "",
    },
  })

  React.useEffect(() => {
    if (tokenFromUrl) {
      setValue("token", tokenFromUrl)
    }
  }, [tokenFromUrl, setValue])

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true)
    try {
      const res = await apiResetPassword(values.token, values.new_password)
      toast.success(res.message)
      router.push("/login")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to reset password."))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 ">
        <h1 className="text-2xl font-semibold tracking-tight">Set new password</h1>
        <p className="text-sm text-muted-foreground">
          Enter your recovery token and pick a secure password
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="token">Reset Token</Label>
          <Input
            id="token"
            placeholder="Paste token from email"
            disabled={isLoading}
            {...register("token")}
          />
          {errors.token && (
            <p className="text-xs text-destructive">{errors.token.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="new_password">New Password</Label>
          <Input
            id="new_password"
            type="password"
            placeholder="••••••••"
            disabled={isLoading}
            {...register("new_password")}
          />
          {errors.new_password && (
            <p className="text-xs text-destructive">{errors.new_password.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full h-10 gap-2" disabled={isLoading}>
          {isLoading ? (
            <>
              <Spinner className="h-4 w-4 animate-spin" />
              Resetting...
            </>
          ) : (
            "Save New Password"
          )}
        </Button>
      </form>

      <div className="text-sm text-muted-foreground">
        Back to{" "}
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

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading...</div>}>
      <ResetPasswordContent />
    </React.Suspense>
  )
}
