// Razorpay Checkout JS loader. The backend returns provider_subscription_id
// after POST /billing/subscription; the browser must open Checkout with it,
// otherwise the subscription stays in "created" and nobody is charged.
// Requires NEXT_PUBLIC_RAZORPAY_KEY_ID (the public key id, safe for the browser).

interface RazorpayOptions {
  key: string
  subscription_id: string
  name: string
  description?: string
  handler: () => void
  modal?: { ondismiss?: () => void }
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void }
  }
}

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js"

function loadScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser only"))
  if (window.Razorpay) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const el = document.createElement("script")
    el.src = SCRIPT_SRC
    el.onload = () => resolve()
    el.onerror = () => reject(new Error("Could not load Razorpay Checkout"))
    document.body.appendChild(el)
  })
}

/** Resolves true when payment succeeded, false if the user dismissed the modal. */
export interface OrderPayment {
  paymentId: string
  signature: string
}

/** One-time payment (wallet top-up). Resolves the proof of payment to send to the server,
 *  or null if the user closed the window. */
export async function openOrderCheckout(opts: {
  keyId: string
  orderId: string
  amountPaise: number
  name: string
  description: string
  prefill?: { name?: string }
}): Promise<OrderPayment | null> {
  await loadScript()
  return new Promise((resolve) => {
    const rzp = new (window.Razorpay as unknown as new (o: Record<string, unknown>) => { open: () => void })({
      key: opts.keyId,
      order_id: opts.orderId,
      amount: opts.amountPaise,
      currency: "INR",
      name: opts.name,
      description: opts.description,
      prefill: opts.prefill,
      handler: (r: { razorpay_payment_id: string; razorpay_signature: string }) =>
        resolve({ paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
      modal: { ondismiss: () => resolve(null) },
    })
    rzp.open()
  })
}

export async function openSubscriptionCheckout(
  subscriptionId: string,
  planName: string
): Promise<boolean> {
  const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  if (!key) throw new Error("NEXT_PUBLIC_RAZORPAY_KEY_ID is not set")
  await loadScript()
  return new Promise((resolve) => {
    const rzp = new window.Razorpay!({
      key,
      subscription_id: subscriptionId,
      name: "Subscription",
      description: planName,
      handler: () => resolve(true),
      modal: { ondismiss: () => resolve(false) },
    })
    rzp.open()
  })
}
