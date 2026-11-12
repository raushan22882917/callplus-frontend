"use client"

import * as React from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ArrowLeft, MailCheck } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiForgotPassword } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"

const schema = z.object({
  email: z.string().email("Please enter a valid work email"),
})

type FormValues = z.infer<typeof schema>

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = React.useState(false)
  const [submitted, setSubmitted] = React.useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true)
    try {
      const res = await apiForgotPassword(values.email)
      toast.success(res.message)
      setSubmitted(true)
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to send reset link."))
    } finally {
      setIsLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="space-y-6">
        <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <MailCheck className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight">Check your email</h1>
          <p className="text-sm text-muted-foreground">
            If an account matches that email, a password reset link has been dispatched.
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login" className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 ">
        <h1 className="text-2xl font-semibold tracking-tight">Reset password</h1>
        <p className="text-sm text-muted-foreground">
          Enter your email to receive recovery instructions
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="jane@company.com"
            autoComplete="email"
            disabled={isLoading}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full h-10 gap-2" disabled={isLoading}>
          {isLoading ? (
            <>
              <Spinner className="h-4 w-4 animate-spin" />
              Sending Link...
            </>
          ) : (
            "Send Reset Instructions"
          )}
        </Button>
      </form>

      <div className="text-sm text-muted-foreground">
        Remembered password?{" "}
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
