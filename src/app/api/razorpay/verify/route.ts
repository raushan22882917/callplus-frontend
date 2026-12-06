import crypto from "crypto"
import { NextResponse } from "next/server"
import { z } from "zod"

const verifySchema = z.object({
  order_id: z.string().min(1),
  payment_id: z.string().min(1),
  signature: z.string().min(1),
})

export async function POST(req: Request) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keySecret) {
    return NextResponse.json(
      { error: "RAZORPAY_KEY_SECRET is not configured on the server." },
      { status: 500 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 })
  }

  const parsed = verifySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Missing payment verification fields." }, { status: 400 })
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${parsed.data.order_id}|${parsed.data.payment_id}`)
    .digest("hex")

  const a = Buffer.from(expected, "utf8")
  const b = Buffer.from(parsed.data.signature, "utf8")
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b)

  if (!valid) {
    return NextResponse.json({ verified: false, error: "Invalid Razorpay signature." }, { status: 400 })
  }

  return NextResponse.json({ verified: true, payment_id: parsed.data.payment_id })
}
