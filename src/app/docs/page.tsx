import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRight } from "lucide-react"
import { V6Shell } from "@/components/landing/v6/landing-v6"
import { CtaBand, PageHero } from "@/components/landing/v6/page-kit"
import { JsonLd } from "@/components/seo/json-ld"
import { pageJsonLd } from "@/lib/seo"

export const metadata: Metadata = {
  title: { absolute: "CallPlus API: AI Voice Agent REST API and Webhooks | CallPlus" },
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
  ["POST", "/phone-numbers", "Register a number from your Vobiz account"],
  ["PATCH", "/phone-numbers/{id}", "Route inbound calls to another agent, or none"],
  ["DELETE", "/phone-numbers/{id}", "Stop routing a number (it stays on your Vobiz account)"],
  ["POST", "/customers", "Create a customer"],
  ["POST", "/campaigns", "Create a voice, WhatsApp, or email campaign"],
  ["POST", "/campaigns/{id}/contacts", "Add customers to a campaign"],
  ["POST", "/campaigns/{id}/launch", "Start a campaign (calls, WhatsApp, or email)"],
]

const EVENTS = ["call.started", "call.ended", "call.transcript_ready", "ticket.created", "message.received", "campaign.completed"]

function Code({ children, label }: { children: string; label: string }) {
  return (
    <div className="lp6-code mt-5">
      <div className="lp6-code-bar">
        <span className="flex gap-1.5" aria-hidden>
          <i className="h-2 w-2 rounded-full bg-white/20" />
          <i className="h-2 w-2 rounded-full bg-white/20" />
          <i className="h-2 w-2 rounded-full bg-white/20" />
        </span>
        <span className="ml-1">{label}</span>
      </div>
      <pre tabIndex={0} aria-label={label}>
        {children}
      </pre>
    </div>
  )
}

function C({ children }: { children: React.ReactNode }) {
  return <code>{children}</code>
}

const TOC = [
  { id: "auth", label: "Authentication" },
  { id: "place-a-call", label: "Place a call" },
  { id: "inbound", label: "Inbound calls" },
  { id: "testing", label: "Testing without dialling" },
  { id: "endpoints", label: "Endpoints" },
  { id: "webhooks", label: "Webhooks" },
]

export default function DocsPage() {
  return (
    <V6Shell>
      <JsonLd data={pageJsonLd({ path: "/docs", name: "CallPlus API", description: "REST API for CallPlus: create AI agents, connect a number you already have, and place calls." })} />

      <PageHero
        crumbs={[{ label: "API docs" }]}
        kicker="Developers"
        title={
          <>
            CallPlus API, <span className="text-[var(--l6-soft)]">over REST.</span>
          </>
        }
        lead={
          <p>
            Create AI agents, connect a number you already have, and place calls over REST. Get a key from the{" "}
            <Link href="/developers" className="font-medium text-[var(--l6-ink)] underline underline-offset-4">
              Developers
            </Link>{" "}
            page after you sign in. Indian numbers come from Vobiz: request one from CallPlus in the app, or use your own Vobiz account.
          </p>
        }
        actions={
          <>
            <Link href="/signup" className="lp6-btn">
              Get a test key <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a href="#endpoints" className="lp6-btn lp6-btn-light">
              See endpoints
            </a>
          </>
        }
        note="Test keys never reach the phone network."
        aside={
          <div className="lp6-stage">
            <div className="lp6-code !mt-0">
              <div className="lp6-code-bar">
                <span className="flex gap-1.5" aria-hidden>
                  <i className="h-2 w-2 rounded-full bg-white/20" />
                  <i className="h-2 w-2 rounded-full bg-white/20" />
                  <i className="h-2 w-2 rounded-full bg-white/20" />
                </span>
                <span className="ml-1">Response · POST /calls with a test key</span>
                <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10.5px]">Example</span>
              </div>
              <pre aria-label="Example response">{`{
  "id": "call_…",
  "direction": "outbound",
  "status": "completed",
  "test_mode": true
}

→ webhook  call.started
→ webhook  call.ended`}</pre>
            </div>
          </div>
        }
      />

      <div className="lp6-inner grid grid-cols-1 gap-12 border-t border-[var(--l6-line)] py-16 sm:py-20 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="On this page" className="lp6-toc hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <p className="mb-3 text-[12px] font-medium uppercase tracking-wider text-[var(--l6-muted)]">On this page</p>
          {TOC.map((t) => (
            <a key={t.id} href={`#${t.id}`}>
              {t.label}
            </a>
          ))}
        </nav>

        <div className="lp6-prose min-w-0 max-w-[46rem]">
          <section aria-labelledby="auth">
            <h2 id="auth">Authentication</h2>
            <p>
              Send your key as a Bearer token. Use <C>ak_test_…</C> keys while building: no real calls are made.
            </p>
            <Code label="Base URL and header">{`Base URL: ${BASE}\nAuthorization: Bearer ak_test_...`}</Code>
            <p>
              Errors are <C>{`{"detail": "..."}`}</C> with a standard HTTP status. A <C>429</C> includes <C>Retry-After</C>.
            </p>
          </section>

          <section aria-labelledby="place-a-call">
            <h2 id="place-a-call">Place a call</h2>
            <p>
              Send an <C>Idempotency-Key</C> so a network retry never dials twice.
            </p>
            <Code label="curl · POST /calls">{`curl -X POST ${BASE}/calls \\
  -H "Authorization: Bearer ak_test_..." \\
  -H "Idempotency-Key: 7d1c0c5e-..." \\
  -H "Content-Type: application/json" \\
  -d '{"direction":"outbound","to_number":"+919876543210","from_number":"+14155550100","ai_agent_id":"<id>"}'`}</Code>
          </section>

          <section aria-labelledby="inbound">
            <h2 id="inbound">Inbound calls</h2>
            <p>
              Customers call a number you own; the AI agent attached to it answers. Register a number on your Vobiz account, attach an agent, then subscribe to <C>call.started</C>, <C>call.ended</C> and <C>call.transcript_ready</C> webhooks to get each call and its transcript. Poll <C>GET /calls?direction=inbound</C> if you prefer. A number with no agent rejects calls cleanly.
            </p>
            <Code label="curl · PATCH /phone-numbers/{id}">{`curl -X PATCH ${BASE}/phone-numbers/<number id> \\
  -H "Authorization: Bearer ak_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"ai_agent_id":"<agent id>"}'`}</Code>
            <p>
              Scopes: <C>numbers:read</C>, <C>numbers:write</C> (also lets the key edit agents), <C>calls:read</C>.
            </p>
          </section>

          <section aria-labelledby="testing">
            <h2 id="testing">Testing without dialling</h2>
            <p>
              A <C>ak_test_</C> key never reaches the phone network. <C>POST /calls</C> with either direction returns a completed call and fires <C>call.started</C> and <C>call.ended</C> (with <C>test_mode: true</C>) to your webhooks, so you can build and verify your handlers first.
            </p>
          </section>

          <section aria-labelledby="endpoints">
            <h2 id="endpoints" className="scroll-mt-24">
              Endpoints
            </h2>
            <ul className="lp6-table-wrap divide-y divide-dashed divide-[var(--l6-line)]">
              {ENDPOINTS.map(([m, p, d]) => (
                <li key={m + p} className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
                  <span className={`lp6-method lp6-method-${m.toLowerCase()}`}>{m}</span>
                  <code className="!bg-transparent !p-0 break-all text-[13px]">{p}</code>
                  <span className="col-start-2 text-[13px] leading-snug text-[var(--l6-muted)] sm:col-start-3">{d}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="webhooks">
            <h2 id="webhooks">Webhooks</h2>
            <p className="flex flex-wrap items-center gap-2">
              <span>Events:</span>
              {EVENTS.map((e) => (
                <C key={e}>{e}</C>
              ))}
            </p>
            <p>
              Each delivery has <C>X-Timestamp</C> and <C>X-Signature</C> (HMAC-SHA256 of <C>timestamp.body</C> with your signing secret). Reject anything older than 5 minutes. Failed deliveries are retried with backoff.
            </p>
            <Code label="Node.js · verify a delivery">{`const expected = crypto
  .createHmac("sha256", SIGNING_SECRET)
  .update(\`\${req.headers["x-timestamp"]}.\${rawBody}\`)
  .digest("hex")
if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(req.headers["x-signature"]))) reject()`}</Code>
          </section>

          <p className="mt-12 rounded-2xl bg-white p-4 text-[13.5px] leading-relaxed text-[var(--l6-muted)] shadow-[0_0_0_1px_var(--l6-line)]">
            Calling Indian numbers for commercial purposes requires TRAI DLT registration and DND scrubbing. You are responsible for consent.
          </p>
        </div>
      </div>

      <CtaBand strong="Build on CallPlus" soft="today." body="Start free, create a test key, and place your first simulated call." secondary={{ href: "/contact", label: "Talk to us" }} />
    </V6Shell>
  )
}
