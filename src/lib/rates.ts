/**
 * The pay-as-you-use rate card. These are the wallet tiers in
 * apps/api/app/services/wallet.py (RATE_TIERS and the message prices).
 * Prices are rupees, excluding GST. The last band does not get cheaper than ₹4 / ₹8.
 */

export interface MinuteTier {
  /** Smallest top-up, in rupees, that earns these rates. */
  from: number
  inbound: number
  outbound: number
}

export const MINUTE_TIERS: MinuteTier[] = [
  { from: 100, inbound: 5, outbound: 9 },
  { from: 1000, inbound: 4.5, outbound: 8.5 },
  { from: 5000, inbound: 4, outbound: 8 },
]

export const MESSAGE_RATES = { whatsapp: 1.5, sms: 0.75, email: 0.2 } as const
export const GST = 0.18

/** Per minute, before GST. A browser call, or a call on a number connected through Exotel (apps/api wallet.py OWN_LINE_PAISE). */
export const OWN_LINE_RATE = 2.5
/** Per minute, before GST, a call to or from outside India: OWN_LINE_RATE plus a 15 rupee carrier charge (credits.py ABROAD_CARRIER_PAISE). */
export const ABROAD_RATE = 17.5

export interface Usage {
  inbound: number
  outbound: number
  whatsapp: number
  sms: number
  email: number
}

export interface Estimate {
  tier: MinuteTier
  lines: { key: keyof Usage; label: string; qty: number; unit: string; rate: number; amount: number }[]
  subtotal: number
  gst: number
  total: number
}

const spendAt = (u: Usage, t: MinuteTier) =>
  u.inbound * t.inbound + u.outbound * t.outbound + u.whatsapp * MESSAGE_RATES.whatsapp + u.sms * MESSAGE_RATES.sms + u.email * MESSAGE_RATES.email

/** What a month of this usage costs. Heavier use earns lower minute rates, as larger top-ups do. */
export function estimate(u: Usage): Estimate {
  // The best tier whose own spend still reaches its threshold, so the rate never undercuts the volume.
  let tier = MINUTE_TIERS[0]
  for (const t of MINUTE_TIERS) if (spendAt(u, t) >= t.from) tier = t
  const lines: Estimate["lines"] = [
    { key: "inbound", label: "Answered calls", qty: u.inbound, unit: "min", rate: tier.inbound, amount: u.inbound * tier.inbound },
    { key: "outbound", label: "Outbound calls", qty: u.outbound, unit: "min", rate: tier.outbound, amount: u.outbound * tier.outbound },
    { key: "whatsapp", label: "WhatsApp messages", qty: u.whatsapp, unit: "msg", rate: MESSAGE_RATES.whatsapp, amount: u.whatsapp * MESSAGE_RATES.whatsapp },
    { key: "sms", label: "SMS", qty: u.sms, unit: "msg", rate: MESSAGE_RATES.sms, amount: u.sms * MESSAGE_RATES.sms },
    { key: "email", label: "Emails to customers", qty: u.email, unit: "msg", rate: MESSAGE_RATES.email, amount: u.email * MESSAGE_RATES.email },
  ]
  const subtotal = lines.reduce((n, l) => n + l.amount, 0)
  return { tier, lines, subtotal, gst: subtotal * GST, total: subtotal * (1 + GST) }
}
