"use client"

import * as React from "react"
import { Check, Copy, Terminal, Play, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

const CODE_EXAMPLES = {
  curl: `curl -X POST https://api.callplus.autobot360.com/api/v1/calls \\
  -H "Authorization: Bearer ak_live_autonxt_9042" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to_number": "+919823044100",
    "ai_agent_id": "agent_priya_service_v2",
    "customer_id": "cust_arvind_9102",
    "direction": "outbound",
    "metadata": {
      "tractor_vin": "MH-12-X45-9042",
      "dispatch_hub": "Pune"
    }
  }'`,
  python: `from autonxt import CallPlusClient

client = CallPlusClient(api_key="ak_live_autonxt_9042")

call = client.calls.create(
    to_number="+919823044100",
    ai_agent_id="agent_priya_service_v2",
    customer_id="cust_arvind_9102",
    direction="outbound",
    metadata={"tractor_vin": "MH-12-X45-9042"}
)

print(f"Call initiated: {call.id} (Status: {call.status})")`,
  node: `import { CallPlus } from "@autonxt/callplus-sdk";

const client = new CallPlus({ apiKey: process.env.CALLPLUS_API_KEY });

const call = await client.calls.create({
  toNumber: "+919823044100",
  agentId: "agent_priya_service_v2",
  direction: "outbound",
  metadata: { tractorVin: "MH-12-X45-9042" }
});

console.log(\`SIP call dispatched: \${call.id}\`);`,
}

const SIMULATED_RESPONSE = `{
  "id": "call_7d1c0c5e-88f2-4911",
  "direction": "outbound",
  "status": "in_progress",
  "latency_ms": 218,
  "carrier": "Twilio_SIP_Trunk",
  "customer": {
    "name": "Arvind Deshmukh",
    "phone": "+919823044100"
  },
  "whatsapp_fallback": true,
  "created_at": "2026-10-04T17:45:00Z"
}`

export function InteractiveTerminal() {
  const [tab, setTab] = React.useState<"curl" | "python" | "node">("curl")
  const [copied, setCopied] = React.useState(false)
  const [hasExecuted, setHasExecuted] = React.useState(false)
  const [isExecuting, setIsExecuting] = React.useState(false)

  const copyCode = () => {
    navigator.clipboard.writeText(CODE_EXAMPLES[tab])
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const runSimulation = () => {
    setIsExecuting(true)
    setTimeout(() => {
      setIsExecuting(false)
      setHasExecuted(true)
    }, 450)
  }

  return (
    <div className="rounded-2xl border border-stone-800 bg-[#08080a] text-zinc-100 shadow-2xl overflow-hidden font-mono text-xs">
      {/* Terminal Titlebar */}
      <div className="bg-stone-900/90 border-b border-stone-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block" />
            <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
          </div>
          <span className="text-stone-400 text-xs flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            CallPlus REST API • POST /api/v1/calls
          </span>
        </div>

        {/* Language Tabs */}
        <div className="flex items-center gap-1 bg-[#08080a] p-1 rounded-lg border border-stone-800">
          {(["curl", "python", "node"] as const).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t)
                setHasExecuted(false)
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                tab === t
                  ? "bg-emerald-600 text-white"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={copyCode}
            className="h-7 text-[11px] border-stone-700 bg-primary text-zinc-200 hover:bg-primary/85 hover:text-white gap-1 px-2.5"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                Copy
              </>
            )}
          </Button>

          <Button
            size="sm"
            onClick={runSimulation}
            disabled={isExecuting}
            className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-1 px-3 shadow-xs"
          >
            <Play className="w-3 h-3 fill-white" />
            {isExecuting ? "Executing..." : "Run Call"}
          </Button>
        </div>
      </div>

      {/* Code Display */}
      <div className="p-4 sm:p-6 overflow-x-auto text-[11.5px] leading-relaxed text-emerald-300 bg-stone-950/70">
        <pre>{CODE_EXAMPLES[tab]}</pre>
      </div>

      {/* Live Response Panel */}
      {hasExecuted && (
        <div className="border-t border-stone-800 bg-stone-900/60 p-4 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-stone-400 font-mono">
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              HTTP 201 Created • Roundtrip: 218ms
            </span>
            <button
              onClick={() => setHasExecuted(false)}
              className="hover:text-white flex items-center gap-1 text-[10px]"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Output
            </button>
          </div>
          <pre className="text-amber-300 text-[11px] bg-[#08080a] p-3 rounded-lg border border-stone-800 overflow-x-auto">
            {SIMULATED_RESPONSE}
          </pre>
        </div>
      )}
    </div>
  )
}
