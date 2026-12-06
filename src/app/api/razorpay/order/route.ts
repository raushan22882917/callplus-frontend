import { NextResponse } from "next/server"
import { z } from "zod"

const orderSchema = z.object({
  amountRupees: z.number().min(200, "Minimum top-up is ₹200").max(500000),
  currency: z.enum(["INR", "USD"]).default("INR"),
  receipt: z.string().max(40).optional(),
})

export async function POST(req: Request) {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET

  if (!keyId || !keySecret) {
    return NextResponse.json(
      { error: "Razorpay server credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured." },
      { status: 500 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 })
  }

  const parsed = orderSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid amount." }, { status: 400 })
  }

  const amountPaise = Math.round(parsed.data.amountRupees * 100)
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64")

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: parsed.data.currency,
      receipt: parsed.data.receipt || `cp_${Date.now()}`,
    }),
  })

  const data = (await res.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } }
  if (!res.ok || !data.id) {
    return NextResponse.json(
      { error: data.error?.description ?? "Could not create Razorpay order." },
      { status: res.status >= 400 ? res.status : 502 },
    )
  }

  return NextResponse.json({
    order_id: data.id,
    key_id: keyId,
    amount_paise: data.amount ?? amountPaise,
    currency: data.currency ?? parsed.data.currency,
  })
}
