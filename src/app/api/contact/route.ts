import { NextResponse } from "next/server"
import { z } from "zod"

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name (at least 2 characters).").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((v) => v || undefined),
  company: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => v || undefined),
  topic: z.enum(["support", "sales", "billing", "security"]),
  message: z
    .string()
    .trim()
    .min(10, "Please share a few details (at least 10 characters).")
    .max(4000, "Message is too long (max 4,000 characters)."),
})

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 })
  }

  const parsed = contactSchema.safeParse(body)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form")
      if (!fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return NextResponse.json(
      { error: "Please check the highlighted fields.", fieldErrors },
      { status: 400 },
    )
  }

  const referenceId = `CP-${Math.floor(100000 + Math.random() * 900000)}`
  const payload = {
    referenceId,
    ...parsed.data,
    receivedAt: new Date().toISOString(),
  }

  const webhook = process.env.CONTACT_WEBHOOK_URL
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    } catch {
      // Do not fail the user's submission if an optional notification webhook is unreachable.
    }
  }

  return NextResponse.json({
    ok: true,
    referenceId,
    receivedAt: payload.receivedAt,
  })
}
