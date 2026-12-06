"use client"

import * as React from "react"
import { ArrowRight, CheckCircle2, LifeBuoy, Loader2, Mail, PhoneCall, ReceiptText, ShieldCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import { SUPPORT_EMAIL } from "@/lib/seo"

type Topic = "support" | "sales" | "billing" | "security"

const TOPICS: { value: Topic; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "support", label: "Help & setup", icon: LifeBuoy },
  { value: "sales", label: "Demo & sales", icon: PhoneCall },
  { value: "billing", label: "Billing", icon: ReceiptText },
  { value: "security", label: "Security", icon: ShieldCheck },
]

interface FieldErrors {
  name?: string
  email?: string
  phone?: string
  company?: string
  topic?: string
  message?: string
}

export function ContactForm() {
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [company, setCompany] = React.useState("")
  const [topic, setTopic] = React.useState<Topic>("support")
  const [message, setMessage] = React.useState("")
  const [errors, setErrors] = React.useState<FieldErrors>({})
  const [serverError, setServerError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [submittedRef, setSubmittedRef] = React.useState<string | null>(null)

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    if (name.trim().length < 2) next.name = "Please enter your name (at least 2 characters)."
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Please enter a valid email address."
    if (message.trim().length < 10) next.message = "Please share a few details (at least 10 characters)."
    return next
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setServerError(null)
    const clientErrors = validate()
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, company, topic, message }),
      })
      const data = (await res.json()) as {
        ok?: boolean
        referenceId?: string
        error?: string
        fieldErrors?: FieldErrors
      }
      if (!res.ok || !data.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors)
        setServerError(data.error ?? "Something went wrong. Please try again or email support.")
        return
      }
      setSubmittedRef(data.referenceId ?? "CP-RECEIVED")
    } catch {
      setServerError("Could not reach the server. Please check your connection or email us directly.")
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setName("")
    setEmail("")
    setPhone("")
    setCompany("")
    setTopic("support")
    setMessage("")
    setErrors({})
    setServerError(null)
    setSubmittedRef(null)
  }

  if (submittedRef) {
    return (
      <div className="rounded-3xl bg-white p-6 shadow-[0_0_0_1px_var(--l6-line),0_20px_50px_-30px_rgba(17,18,20,0.25)] sm:p-8">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" aria-hidden />
        </div>
        <h3 className="mt-5 text-[22px] font-medium tracking-tight text-[var(--l6-ink)]">
          Message received
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--l6-muted)]">
          Thanks, <span className="font-medium text-[var(--l6-ink)]">{name}</span>. We have logged your request and will reply to{" "}
          <span className="font-medium text-[var(--l6-ink)]">{email}</span>.
        </p>
        <div className="mt-5 rounded-2xl border border-[var(--l6-line)] bg-[var(--l6-paper)] px-4 py-3 text-[13.5px]">
          <span className="text-[var(--l6-muted)]">Reference ID: </span>
          <span className="font-mono font-semibold text-[var(--l6-ink)]">{submittedRef}</span>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={resetForm} className="lp6-btn lp6-btn-sm">
            Send another message
          </button>
          <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`[${submittedRef}] Follow-up`)}`} className="lp6-btn lp6-btn-light lp6-btn-sm">
            <Mail className="h-3.5 w-3.5" aria-hidden /> Attach screenshot via email
          </a>
        </div>
      </div>
    )
  }

  const inputBase =
    "mt-1.5 w-full rounded-xl border border-[var(--l6-line)] bg-[var(--l6-paper)] px-3.5 py-2.5 text-[14.5px] text-[var(--l6-ink)] placeholder:text-[var(--l6-soft)] transition focus:border-[var(--l6-brand)] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--l6-brand)]/25"

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-3xl bg-white p-6 shadow-[0_0_0_1px_var(--l6-line),0_20px_50px_-30px_rgba(17,18,20,0.22)] sm:p-8"
    >
      <div>
        <span className="block text-[13px] font-medium text-[var(--l6-ink)]">What can we help with?</span>
        <div role="radiogroup" aria-label="Contact topic" className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TOPICS.map((t) => {
            const Icon = t.icon
            const active = topic === t.value
            return (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTopic(t.value)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[13px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--l6-brand)]/40",
                  active
                    ? "border-[var(--l6-ink)] bg-[var(--l6-ink)] text-white"
                    : "border-[var(--l6-line)] bg-[var(--l6-paper)] text-[var(--l6-muted)] hover:border-[var(--l6-line-strong)] hover:text-[var(--l6-ink)]",
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-[13px] font-medium text-[var(--l6-ink)]">
            Full name <span className="text-[var(--l6-brand)]">*</span>
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (errors.name) setErrors((p) => ({ ...p, name: undefined }))
            }}
            placeholder="Asha Nair"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-err" : undefined}
            className={cn(inputBase, errors.name && "border-red-500 focus:border-red-500")}
          />
          {errors.name ? (
            <p id="contact-name-err" className="mt-1.5 text-[12px] text-red-600">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="contact-email" className="block text-[13px] font-medium text-[var(--l6-ink)]">
            Work email <span className="text-[var(--l6-brand)]">*</span>
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (errors.email) setErrors((p) => ({ ...p, email: undefined }))
            }}
            placeholder="asha@apnasalon.in"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-err" : undefined}
            className={cn(inputBase, errors.email && "border-red-500 focus:border-red-500")}
          />
          {errors.email ? (
            <p id="contact-email-err" className="mt-1.5 text-[12px] text-red-600">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="contact-phone" className="block text-[13px] font-medium text-[var(--l6-ink)]">
            Phone or WhatsApp <span className="font-normal text-[var(--l6-muted)]">(optional)</span>
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98••• •••••"
            className={inputBase}
          />
        </div>

        <div>
          <label htmlFor="contact-company" className="block text-[13px] font-medium text-[var(--l6-ink)]">
            Business / workspace <span className="font-normal text-[var(--l6-muted)]">(optional)</span>
          </label>
          <input
            id="contact-company"
            name="company"
            type="text"
            autoComplete="organization"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Apna Clinic, Mumbai"
            className={inputBase}
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="contact-message" className="block text-[13px] font-medium text-[var(--l6-ink)]">
          How can we help? <span className="text-[var(--l6-brand)]">*</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          value={message}
          onChange={(e) => {
            setMessage(e.target.value)
            if (errors.message) setErrors((p) => ({ ...p, message: undefined }))
          }}
          placeholder="Tell us what you were doing, your workspace name, or what you'd like to set up. Do not include passwords or API keys."
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-msg-err" : undefined}
          className={cn(inputBase, "resize-y", errors.message && "border-red-500 focus:border-red-500")}
        />
        {errors.message ? (
          <p id="contact-msg-err" className="mt-1.5 text-[12px] text-red-600">
            {errors.message}
          </p>
        ) : null}
      </div>

      {serverError ? (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
          {serverError}
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={submitting}
          className="lp6-btn disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Sending…
            </>
          ) : (
            <>
              Send message <ArrowRight className="h-4 w-4" aria-hidden />
            </>
          )}
        </button>
        <p className="text-[12.5px] text-[var(--l6-muted)]">
          Or email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-[var(--l6-ink)] underline underline-offset-4">
            {SUPPORT_EMAIL}
          </a>
        </p>
      </div>
    </form>
  )
}
