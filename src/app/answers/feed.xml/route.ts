import { ANSWERS, ANSWERS_UPDATED, answerUrl } from "@/lib/answers"
import { SITE_NAME, SITE_URL } from "@/lib/seo"

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

export function GET() {
  const items = ANSWERS.map((answer) => `
    <item>
      <title>${escapeXml(answer.question)}</title>
      <link>${answerUrl(answer.slug)}</link>
      <guid>${answerUrl(answer.slug)}</guid>
      <pubDate>${ANSWERS_UPDATED}</pubDate>
      <description>${escapeXml(answer.direct)}</description>
    </item>`).join("")
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${SITE_NAME} answers</title>
    <link>${SITE_URL}/answers</link>
    <description>Direct answers about CallPlus by Autobot360.</description>
    ${items}
  </channel>
</rss>`
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  })
}
