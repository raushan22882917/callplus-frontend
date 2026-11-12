import { llmsText } from "@/lib/answers"

export function GET() {
  return new Response(llmsText(false), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  })
}
