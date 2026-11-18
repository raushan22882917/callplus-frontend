import type { MetadataRoute } from "next"
import { ANSWERS, ANSWERS_UPDATED, answerUrl } from "@/lib/answers"
import { SITE_URL } from "@/lib/seo"

const updated = new Date(ANSWERS_UPDATED)

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, lastModified: updated, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/answers`, lastModified: updated, changeFrequency: "weekly", priority: 0.9 },
    ...ANSWERS.map((answer) => ({
      url: answerUrl(answer.slug),
      lastModified: updated,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/docs`, lastModified: updated, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/privacy`, lastModified: updated, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: updated, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/pricing`, lastModified: updated, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/about`, lastModified: updated, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/contact`, lastModified: updated, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/security`, lastModified: updated, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/signup`, lastModified: updated, changeFrequency: "monthly", priority: 0.8 },
  ]
}
