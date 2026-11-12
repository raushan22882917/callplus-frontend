import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/seo"

// Signed-in screens, and the one-time links people get by email, stay out of the index.
const PRIVATE = [
  "/dashboard", "/inbox", "/calls", "/live", "/agents", "/campaigns", "/customers", "/tickets", "/insights",
  "/integrations", "/phone-numbers", "/whatsapp", "/channels", "/crm", "/operations", "/workflows", "/workspace",
  "/settings", "/team", "/billing", "/payments", "/developers", "/telephony", "/blocklist", "/guardrails",
  "/audit-log", "/assistant", "/admin", "/sso/", "/reset-password", "/forgot-password",
  "/login", "/call/", "/loader-preview", "/api/",
]

// Answer engines may read the public pages. The private list above still applies to each of them.
const ANSWER_ENGINES = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Claude-SearchBot",
  "Google-Extended", "Applebot-Extended", "Bingbot", "Amazonbot",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      ...ANSWER_ENGINES.map((userAgent) => ({ userAgent, allow: "/", disallow: PRIVATE })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
