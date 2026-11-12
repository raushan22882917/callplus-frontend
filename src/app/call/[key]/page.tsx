import type { Metadata } from "next"
import { WebCallPanel } from "@/components/web-call/web-call-panel"

// A shareable page for a business's voice line: link to it, or put it in an iframe on your site.
export const metadata: Metadata = { title: "Call us", robots: { index: false, follow: false } }

export default async function CallPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  return (
    <main className="grid min-h-screen place-items-center bg-[#06142F] px-5 py-10">
      <WebCallPanel publicKey={key} title="Call us" className="w-full max-w-sm" />
    </main>
  )
}
