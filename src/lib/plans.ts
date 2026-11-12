/**
 * Mirrors the plan catalogue in the backend (apps/api/app/services/plans.py).
 * Prices are rupees excluding GST. Why these numbers: docs/BILLING.md in the
 * backend repo and scripts/cost_model.py. Annual = ten months for twelve.
 */
export interface Tier {
  name: string
  tag: string
  blurb: string
  monthly: number
  yearly: number
  features: string[]
  cta: string
  featured?: boolean
}

export const TIERS: Tier[] = [
  {
    name: "Free",
    tag: "No card needed",
    blurb: "Try the whole thing end to end before you commit.",
    monthly: 0,
    yearly: 0,
    features: [
      "10 AI call minutes, once",
      "Calls up to 5 minutes",
      "50 WhatsApp messages",
      "1 agent and 1 phone number",
    ],
    cta: "Start free",
  },
  {
    name: "Starter",
    tag: "Small teams",
    blurb: "One line on autopilot.",
    monthly: 2999,
    yearly: 29990,
    features: [
      "300 AI call minutes a month",
      "Calls up to 15 minutes",
      "1,000 WhatsApp messages a month",
      "3 agents and 2 phone numbers",
    ],
    cta: "Get started",
  },
  {
    name: "Growth",
    tag: "Most popular",
    blurb: "Real inbound and outbound volume.",
    monthly: 12999,
    yearly: 129990,
    features: [
      "1,500 AI call minutes a month",
      "Calls up to 30 minutes",
      "5,000 WhatsApp messages a month",
      "10 agents and 5 phone numbers",
    ],
    cta: "Get started",
    featured: true,
  },
  {
    name: "Scale",
    tag: "Large operations",
    blurb: "Headroom for a busy floor.",
    monthly: 54999,
    yearly: 549990,
    features: [
      "6,000 AI call minutes a month",
      "Calls up to 60 minutes",
      "25,000 WhatsApp messages a month",
      "50 agents and 20 phone numbers",
    ],
    cta: "Get started",
  },
]
