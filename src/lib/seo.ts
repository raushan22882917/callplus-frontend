/** One place for the facts search engines and AI answer engines read about CallPlus. */

import { LOWEST, STARTING } from "@/lib/rates"

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://callplus.autobot360.com").replace(/\/$/, "")
export const SITE_NAME = "CallPlus"
export const SUPPORT_EMAIL = "support@autobot360.com"
export const SITE_TITLE = "CallPlus by Autobot360: AI calls and WhatsApp for India"
export const SITE_DESCRIPTION =
  "Autobot360's CallPlus answers phone calls and WhatsApp in 22 Indian languages and English. AI calls from ₹3.25 a minute, pay as you go from a ₹100 top-up, no monthly fee. 10 free minutes, no card."

/** A post we published that names this site. Not a profile we do not have. */
export const SAME_AS = [
  "https://dev.to/autobot360_decee0e0efdcf7/why-we-built-an-ai-call-agent-that-speaks-hindi-and-english-4bbb",
]

export const KEYWORDS = [
  "CallPlus",
  "Autobot360",
  "AI receptionist India",
  "AI call center India",
  "Hindi AI voice agent",
  "WhatsApp AI agent",
  "AI call center software India",
  "AI calling agent Hindi",
  "AI voice agent for business",
  "AI call cost per minute India",
  "cheap AI calling India",
  "pay as you go AI call agent",
  "AI receptionist price India",
  "low cost AI voice agent Hindi",
]

export const NOINDEX = { robots: { index: false, follow: false } } as const

export interface FaqGroup {
  group: string
  items: [string, string][]
}

export interface PlanFact {
  name: string
  blurb: string
  monthly: number
  yearly: number
}

/** Pay-as-you-go prices as schema.org offers: a range per minute, from the smallest top-up to the largest. */
export const PER_MINUTE_OFFERS = [
  { name: "Pay as you go: answered AI call", low: LOWEST.inbound, high: STARTING.inbound },
  { name: "Pay as you go: outbound AI call", low: LOWEST.outbound, high: STARTING.outbound },
].map((o) => ({
  "@type": "Offer",
  name: o.name,
  description: `Prepaid wallet, no monthly fee. ₹${o.low} to ₹${o.high} a minute before GST, lower on bigger top-ups. Top up from ₹${STARTING.topup}.`,
  price: String(o.low),
  priceCurrency: "INR",
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: String(o.low),
    minPrice: String(o.low),
    maxPrice: String(o.high),
    priceCurrency: "INR",
    unitText: "minute",
    unitCode: "MIN",
    valueAddedTaxIncluded: false,
  },
  availability: "https://schema.org/InStock",
  category: "Pay as you go",
  url: `${SITE_URL}/pricing`,
}))

/** schema.org graph for the home page: organisation, site, product with plans, and the FAQ. */
/** Title and description for the home page alone; other pages use the site defaults. */
export const HOME_TITLE = "AI Receptionist & Call Center Software for India | CallPlus"
export const HOME_DESCRIPTION =
  "AI receptionist for Indian businesses: answers calls and WhatsApp in Hindi, English and 9 more languages. From ₹3.25 a minute, pay as you go, no monthly fee. 10 free minutes."

/** schema.org graph for the home page: organisation, site and product with plans. No FAQPage: Google
 *  shows no FAQ rich result any more, and the visible FAQ on the page serves people directly. */
export function homeJsonLd(plans: PlanFact[]) {
  const org = `${SITE_URL}/#organization`
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": org,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/icons/icon.svg`,
        description: SITE_DESCRIPTION,
        disambiguatingDescription:
          "CallPlus by Autobot360 is the product at callplus.autobot360.com. It is not callplus.in and not callplusai.com.",
        areaServed: "IN",
        email: SUPPORT_EMAIL,
        contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", email: SUPPORT_EMAIL, areaServed: "IN" }],
        parentOrganization: { "@type": "Organization", name: "Autobot360" },
        subjectOf: SAME_AS.map((url) => ({ "@type": "Article", url })),
        knowsAbout: ["AI receptionist", "AI voice agents", "WhatsApp", "Indian languages"],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: "en-IN",
        publisher: { "@id": org },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#app`,
        name: SITE_NAME,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description: SITE_DESCRIPTION,
        url: SITE_URL,
        publisher: { "@id": org },
        featureList: [
          "Answers phone calls with an AI voice agent",
          "Replies on WhatsApp",
          "Understands 22 Indian languages and English",
          "Books and reschedules appointments",
          "Calls people back when they ask",
          "Speaks English and 10 Indian languages aloud",
          "Hands over to your team with a full transcript",
          "Indian +91 numbers on paid plans",
        ],
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice: String(Math.min(...plans.map((p) => p.monthly))),
          highPrice: String(Math.max(...plans.map((p) => p.monthly))),
          offerCount: plans.length + PER_MINUTE_OFFERS.length,
          offers: [...PER_MINUTE_OFFERS, ...plans.map((p) => ({
            "@type": "Offer",
            name: p.name,
            description: p.blurb,
            price: String(p.monthly),
            priceCurrency: "INR",
            priceSpecification: { "@type": "UnitPriceSpecification", price: String(p.monthly), priceCurrency: "INR", unitText: "month", valueAddedTaxIncluded: false },
            availability: "https://schema.org/InStock",
            category: p.monthly === 0 ? "Free" : "Subscription",
            url: `${SITE_URL}/pricing`,
          }))],
        },
      },
    ],
  }
}


export type PageKind = "WebPage" | "AboutPage" | "ContactPage"

/**
 * schema.org graph for an ordinary public page: the page itself, a breadcrumb, and links to the
 * organisation and website defined on the home page (same @id). `extra` is merged into the page node.
 */
export function pageJsonLd(opts: { path: string; name: string; description: string; kind?: PageKind; extra?: Record<string, unknown> }) {
  const url = `${SITE_URL}${opts.path}`
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": opts.kind ?? "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: opts.name,
        description: opts.description,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        ...opts.extra,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: opts.name, item: url },
        ],
      },
    ],
  }
}
