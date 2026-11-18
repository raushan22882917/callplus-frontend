import Link from "next/link"
import type { Metadata } from "next"
import { JsonLd } from "@/components/seo/json-ld"
import { pageJsonLd } from "@/lib/seo"

export const metadata: Metadata = {
  title: "CallPlus API",
  description: "Create CallPlus agents, connect a number you already have, and place calls over REST. Test keys never reach the phone network.",
  alternates: { canonical: "/docs" },
}

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.callplus.autobot360.com/api/v1"

const ENDPOINTS: [string, string, string][] = [
  ["POST", "/calls", "Place an outbound AI call (test keys: simulate either direction)"],
  ["GET", "/calls?direction=inbound|outbound&status=…", "List and filter calls"],
  ["GET", "/calls/{id}/transcript", "Turn-by-turn transcript"],
  ["POST", "/ai-agents", "Create an AI agent (prompt, language, voice)"],
  ["PATCH", "/ai-agents/{id}", "Update or activate an agent"],
  ["PUT", "/ai-agents/{id}/tools", "Enable tools such as transfer_call or create_ticket"],
  ["GET", "/phone-numbers/available", "Search Twilio numbers you can buy on your own account"],
  ["POST", "/phone-numbers/provision", "Buy a number on your own Twilio account and attach an agent (Twilio charges you)"],
  ["POST", "/phone-numbers", "Register a number you already own"],
  ["PATCH", "/phone-numbers/{id}", "Route inbound calls to another agent, or none"],
  ["DELETE", "/phone-numbers/{id}", "Stop routing a number (does not release it at Twilio)"],
  ["POST", "/customers", "Create a customer"],
  ["POST", "/campaigns", "Create a voice, WhatsApp, or email campaign"],
  ["POST", "/campaigns/{id}/contacts", "Add customers to a campaign"],
  ["POST", "/campaigns/{id}/launch", "Start a campaign (calls, WhatsApp, or email)"],
]

const EVENTS = ["call.started", "call.ended", "call.transcript_ready", "ticket.created", "message.received", "campaign.completed"]

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-md bg-[#08080a] p-4 text-[12px] leading-relaxed text-zinc-100">{children}</pre>
  )
}

export default function DocsPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-4 py-12 text-sm text-stone-700">
      <JsonLd data={pageJsonLd({ path: "/docs", name: "CallPlus API", description: "REST API for CallPlus: create AI agents, connect a number you already have, and place calls." })} />
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-stone-900">CallPlus API</h1>
        <p>
          Create AI agents, connect a number you already have, and place calls over REST. Get a key from the{" "}
          <Link href="/developers" className="underline">Developers</Link> page after you sign in.
          Indian numbers are not sold here. They come from your Exotel account, or you connect Twilio.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Authentication</h2>
        <p>Send your key as a Bearer token. Use <code>ak_test_…</code> keys while building: no real calls are made.</p>
        <Code>{`Base URL: ${BASE}\nAuthorization: Bearer ak_test_...`}</Code>
        <p>Errors are <code>{`{"detail": "..."}`}</code> with a standard HTTP status. A <code>429</code> includes <code>Retry-After</code>.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Place a call</h2>
        <p>Send an <code>Idempotency-Key</code> so a network retry never dials twice.</p>
        <Code>{`curl -X POST ${BASE}/calls \\
  -H "Authorization: Bearer ak_test_..." \\
  -H "Idempotency-Key: 7d1c0c5e-..." \\
  -H "Content-Type: application/json" \\
  -d '{"direction":"outbound","to_number":"+919876543210","from_number":"+14155550100","ai_agent_id":"<id>"}'`}</Code>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Inbound calls</h2>
        <p>
          Customers call a number you own; the AI agent attached to it answers. Provision or register a number, attach an agent, then
          subscribe to <code>call.started</code>, <code>call.ended</code> and <code>call.transcript_ready</code> webhooks to get each call and its
          transcript. Poll <code>GET /calls?direction=inbound</code> if you prefer. A number with no agent rejects calls cleanly.
        </p>
        <Code>{`curl -X PATCH ${BASE}/phone-numbers/<number id> \\
  -H "Authorization: Bearer ak_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"ai_agent_id":"<agent id>"}'`}</Code>
        <p>Scopes: <code>numbers:read</code>, <code>numbers:write</code> (also lets the key edit agents), <code>calls:read</code>.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Testing without dialling</h2>
        <p>
          A <code>ak_test_</code> key never reaches the phone network. <code>POST /calls</code> with either direction returns a completed
          call and fires <code>call.started</code> and <code>call.ended</code> (with <code>test_mode: true</code>) to your webhooks, so you can build and
          verify your handlers first.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Endpoints</h2>
        <div className="divide-y divide-stone-200 rounded-md border border-stone-200">
          {ENDPOINTS.map(([m, p, d]) => (
            <div key={m + p} className="flex flex-wrap items-baseline gap-x-3 p-3">
              <span className="w-12 font-mono text-xs font-semibold">{m}</span>
              <code className="text-xs">{p}</code>
              <span className="text-xs text-stone-500">{d}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Webhooks</h2>
        <p>Events: {EVENTS.map((e) => <code key={e} className="mr-2">{e}</code>)}</p>
        <p>
          Each delivery has <code>X-Timestamp</code> and <code>X-Signature</code> (HMAC-SHA256 of <code>timestamp.body</code> with your
          signing secret). Reject anything older than 5 minutes. Failed deliveries are retried with backoff.
        </p>
        <Code>{`const expected = crypto
  .createHmac("sha256", SIGNING_SECRET)
  .update(\`\${req.headers["x-timestamp"]}.\${rawBody}\`)
  .digest("hex")
if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(req.headers["x-signature"]))) reject()`}</Code>
      </section>

      <p className="text-xs text-stone-500">
        Calling Indian numbers for commercial purposes requires TRAI DLT registration and DND scrubbing. You are responsible for consent.
      </p>
    </main>
  )
}
