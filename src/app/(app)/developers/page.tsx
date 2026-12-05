"use client";

import { useState } from "react";
import { ApiKeysTable } from "@/components/developers/api-keys-table";
import { parseIps } from "@/components/developers/key-health";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiListApiKeys,
  apiCreateApiKey,
  apiListWebhookEndpoints,
  apiCreateWebhookEndpoint,
  apiUpdateWebhookEndpoint,
  apiDeleteWebhookEndpoint,
  apiTestWebhookEndpoint,
  apiListWebhookDeliveries,
  apiGetUsage,
} from "@/lib/api/endpoints";
import { API_BASE_URL, getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate, formatMoney } from "@/lib/utils";
import type { ApiKeyScope, WebhookEvent } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { McpTab, MCP_STARTER_SCOPES } from "@/components/developers/mcp-tab";
import { ApiExplorer } from "@/components/developers/api-explorer";
import { apiListMcpTools } from "@/lib/api/developer-explorer";
import { Copy, Plus, Webhook, Send, Trash2, AlertTriangle, Lock } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { PageTitle } from "@/components/app/page-header"

import { TabStrip } from "@/components/ui/tabs"
const ALL_SCOPES: ApiKeyScope[] = [
  "calls:write",
  "calls:read",
  "agents:read",
  "agents:write",
  "customers:read",
  "customers:write",
  "messages:write",
  "numbers:read",
  "numbers:write",
  "campaigns:read",
  "campaigns:write",
  "webhooks:manage",
];

const ALL_EVENTS: WebhookEvent[] = [
  "call.started",
  "call.ended",
  "call.transcript_ready",
  "ticket.created",
  "message.received",
  "campaign.completed",
  "csat.received",
];

type Tab = "keys" | "explorer" | "mcp" | "webhooks" | "usage" | "quickstart";

function copy(text: string, label: string) {
  navigator.clipboard.writeText(text);
  toast.success(`${label} copied`);
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

export default function DevelopersPage() {
  const queryClient = useQueryClient();
  const tenantId = useAuthStore((s) => s.currentTenant?.id);
  // The /developer/* routes need integrations.manage; settings.manage is the
  // other admin-level grant that unlocks this page.
  const canUse = useAuthStore((s) => s.hasPermission("integrations.manage") || s.hasPermission("settings.manage"));
  const [tab, setTab] = useState<Tab>("keys");

  // API keys
  const [keyOpen, setKeyOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [keyMode, setKeyMode] = useState<"live" | "test">("test");
  const [keyScopes, setKeyScopes] = useState<ApiKeyScope[]>(["calls:write", "calls:read"]);
  const [keyIps, setKeyIps] = useState("");
  const [keyExpiryDays, setKeyExpiryDays] = useState(0);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);

  // Webhooks
  const [hookOpen, setHookOpen] = useState(false);
  const [hookUrl, setHookUrl] = useState("");
  const [hookEvents, setHookEvents] = useState<WebhookEvent[]>(["call.ended"]);
  const [revealedHookSecret, setRevealedHookSecret] = useState<string | null>(null);

  const keysQuery = useQuery({
    queryKey: ["api-keys", tenantId],
    queryFn: apiListApiKeys,
    enabled: !!tenantId && canUse,
    retry: false,
  });
  const hooksQuery = useQuery({
    queryKey: ["webhook-endpoints", tenantId],
    queryFn: apiListWebhookEndpoints,
    enabled: !!tenantId && tab === "webhooks",
    retry: false,
  });
  const deliveriesQuery = useQuery({
    queryKey: ["webhook-deliveries", tenantId],
    queryFn: () => apiListWebhookDeliveries(20),
    enabled: !!tenantId && tab === "webhooks",
    retry: false,
  });
  const usageQuery = useQuery({
    queryKey: ["usage", tenantId],
    queryFn: apiGetUsage,
    enabled: !!tenantId && tab === "usage",
    retry: false,
  });
  const mcpToolsQuery = useQuery({
    queryKey: ["mcp-tools", tenantId],
    queryFn: apiListMcpTools,
    enabled: !!tenantId && canUse && tab === "mcp",
    staleTime: 5 * 60_000,
    retry: false,
  });

  const createKey = useMutation({
    mutationFn: apiCreateApiKey,
    onSuccess: (k) => {
      setRevealedSecret(k.secret);
      setKeyOpen(false);
      setKeyName("");
      setKeyIps("");
      setKeyExpiryDays(0);
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: (e) => toast.error("Could not create key", { description: getApiErrorMessage(e) }),
  });
  const createHook = useMutation({
    mutationFn: apiCreateWebhookEndpoint,
    onSuccess: (h) => {
      setRevealedHookSecret(h.signing_secret);
      setHookOpen(false);
      setHookUrl("");
      queryClient.invalidateQueries({ queryKey: ["webhook-endpoints"] });
    },
    onError: (e) => toast.error("Could not add endpoint", { description: getApiErrorMessage(e) }),
  });
  const toggleHook = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      apiUpdateWebhookEndpoint(id, { enabled }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["webhook-endpoints"] }),
    onError: (e) => toast.error("Update failed", { description: getApiErrorMessage(e) }),
  });
  const deleteHook = useMutation({
    mutationFn: apiDeleteWebhookEndpoint,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["webhook-endpoints"] }),
    onError: (e) => toast.error("Delete failed", { description: getApiErrorMessage(e) }),
  });
  const testHook = useMutation({
    mutationFn: apiTestWebhookEndpoint,
    onSuccess: (d) => {
      toast.success(`Test event sent (${d.status})`);
      queryClient.invalidateQueries({ queryKey: ["webhook-deliveries"] });
    },
    onError: (e) => toast.error("Test failed", { description: getApiErrorMessage(e) }),
  });

  const notImplemented = (err: unknown) => {
    const status = (err as { response?: { status?: number } })?.response?.status;
    return status === 404 || status === 405;
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "keys", label: "API keys" },
    { id: "explorer", label: "API explorer" },
    { id: "mcp", label: "Connect an AI agent" },
    { id: "webhooks", label: "Webhooks" },
    { id: "usage", label: "Usage" },
    { id: "quickstart", label: "Quickstart" },
  ];

  const backendMissing = (err: unknown) =>
    notImplemented(err) ? (
      <Card className="p-6 text-xs border-amber-200 bg-amber-50/50">
        <div className="flex items-start gap-2 text-amber-800">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <p>
            The backend doesn&apos;t expose <code className="font-mono">/developer/*</code> yet. Implement
            the contract in <code className="font-mono">docs/backend-requirements.md</code> and this
            page will start working.
          </p>
        </div>
      </Card>
    ) : null;

  const keys = keysQuery.data ?? [];
  const hooks = hooksQuery.data ?? [];
  const deliveries = deliveriesQuery.data ?? [];
  const usage = usageQuery.data;

  if (!canUse) {
    return (
      <div className="space-y-6">
        <PageTitle title="Developers" description={<>API keys, an API explorer, AI agent connections (MCP) and webhooks.</>} />
        <Card className="flex flex-col items-center gap-2 border border-border p-10 text-center">
          <Lock className="h-8 w-8 stroke-1 text-stone-400" />
          <h2 className="text-sm font-semibold text-stone-900">Only workspace admins can use developer tools</h2>
          <p className="max-w-md text-xs text-stone-500">
            API keys and AI agent connections can read and act on your whole workspace, so they need the manage-integrations or manage-settings
            permission. Ask your workspace owner for access.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="min-w-0 flex-1">
        <PageTitle title="Developers" description={<>Build on CallPlus: API keys, an API explorer to try every endpoint, AI agent connections over MCP, and signed webhooks.</>} />
      </div>

      <TabStrip label="Developer sections" active={tab} onSelect={(id) => setTab(id as Tab)} items={tabs} />

      {tab === "keys" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" className="text-xs" onClick={() => setKeyOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Create key
            </Button>
          </div>
          {backendMissing(keysQuery.error)}
          <ApiKeysTable keys={keys} loading={keysQuery.isLoading} onSecret={setRevealedSecret} />
        </div>
      )}

      {tab === "webhooks" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" className="text-xs" onClick={() => setHookOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add endpoint
            </Button>
          </div>
          {backendMissing(hooksQuery.error)}
          <Card className="divide-y divide-stone-100 border border-border">
            {hooks.length === 0 && !hooksQuery.isLoading && (
              <div className="flex flex-col items-center py-12 text-stone-500 text-xs">
                <Webhook className="h-8 w-8 stroke-1 mb-2" />
                No endpoints. Add one to receive call and ticket events.
              </div>
            )}
            {hooks.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="min-w-0">
                  <p className="font-mono font-medium text-stone-900 truncate">{h.url}</p>
                  <p className="text-stone-500 mt-0.5">{h.events.join(", ")}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => testHook.mutate(h.id)}>
                    <Send className="mr-1 h-3 w-3" /> Test
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => toggleHook.mutate({ id: h.id, enabled: !h.enabled })}
                  >
                    {h.enabled ? "Disable" : "Enable"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs hover:text-red-600"
                    onClick={() => confirm("Delete this endpoint?") && deleteHook.mutate(h.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </Card>

          <h2 className="text-sm font-semibold text-stone-900">Recent deliveries</h2>
          <Card className="divide-y divide-stone-100 border border-border">
            {deliveries.length === 0 ? (
              <p className="p-4 text-xs text-stone-500">No deliveries yet.</p>
            ) : (
              deliveries.map((d) => (
                <div key={d.id} className="flex items-center justify-between p-3 text-xs font-mono">
                  <span>{d.event}</span>
                  <span className={d.status === "failed" ? "text-red-600" : d.status === "succeeded" ? "text-emerald-600" : "text-stone-500"}>
                    {d.status} {d.response_code ?? ""} · {d.attempts} attempt{d.attempts === 1 ? "" : "s"}
                  </span>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {tab === "usage" && (
        <div className="space-y-4">
          {backendMissing(usageQuery.error)}
          {usageQuery.isLoading && <Spinner className="h-5 w-5 animate-spin text-stone-400" />}
          {usage && (
            <>
              <p className="text-xs text-stone-500">
                {formatDate(usage.period_start)} – {formatDate(usage.period_end)}
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Call minutes", usage.call_minutes.toLocaleString(), usage.quota.call_minutes ? `of ${usage.quota.call_minutes.toLocaleString()}` : "no cap"],
                  ["API requests", usage.api_requests.toLocaleString(), usage.quota.api_requests_per_minute ? `${usage.quota.api_requests_per_minute}/min limit` : "no limit"],
                  ["WhatsApp msgs", usage.whatsapp_messages.toLocaleString(), ""],
                  ["Est. cost", formatMoney(usage.estimated_cost_paise, "INR"), "this period"],
                ].map(([label, value, sub]) => (
                  <Card key={label} className="p-4 border border-border">
                    <p className="text-[12px] font-medium text-stone-500">{label}</p>
                    <p className="text-2xl font-bold font-mono text-stone-900">{value}</p>
                    <p className="text-[11px] text-stone-500">{sub}</p>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {tab === "quickstart" && (
        <div className="space-y-4">
          <Card className="p-5 space-y-3 border border-border">
            <h2 className="text-sm font-semibold text-stone-900">Outbound: your app calls a customer</h2>
            <p className="text-xs text-stone-600">
              Needs scope <code className="font-mono">calls:write</code>. Use a <b>test</b> key first: no real call is dialled, nothing is billed,
              and you still get the <code className="font-mono">call.started</code> and <code className="font-mono">call.ended</code> webhooks.
            </p>
            <pre className="overflow-x-auto rounded-md bg-[#08080a] p-4 text-[11px] leading-relaxed text-zinc-100">{`curl -X POST ${API_BASE_URL}/calls \\
  -H "Authorization: Bearer ak_test_..." \\
  -H "Idempotency-Key: $(uuidgen)" \\
  -H "Content-Type: application/json" \\
  -d '{
    "direction": "outbound",
    "to_number": "+919876543210",
    "from_number": "+14155550100",
    "ai_agent_id": "<agent id>"
  }'`}</pre>
          </Card>

          <Card className="p-5 space-y-3 border border-border">
            <h2 className="text-sm font-semibold text-stone-900">Inbound: customers call your number</h2>
            <ol className="list-decimal pl-4 text-xs text-stone-600 space-y-1">
              <li>Add your Exotel number: <code className="font-mono">POST /phone-numbers</code> registers it.</li>
              <li>Point it at an AI agent, and change it any time with <code className="font-mono">PATCH /phone-numbers/{"{id}"}</code>.</li>
              <li>Add a webhook for <code className="font-mono">call.started</code>, <code className="font-mono">call.ended</code> and <code className="font-mono">call.transcript_ready</code>.</li>
              <li>List inbound calls with <code className="font-mono">GET /calls?direction=inbound</code>.</li>
            </ol>
            <pre className="overflow-x-auto rounded-md bg-[#08080a] p-4 text-[11px] leading-relaxed text-zinc-100">{`# route a number to an agent (scope: numbers:write)
curl -X PATCH ${API_BASE_URL}/phone-numbers/<number id> \\
  -H "Authorization: Bearer ak_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"ai_agent_id": "<agent id>"}'

# recent inbound calls (scope: calls:read)
curl "${API_BASE_URL}/calls?direction=inbound&limit=20" \\
  -H "Authorization: Bearer ak_live_..."`}</pre>
            <p className="text-xs text-stone-500">
              To try inbound without a phone, send a test-key <code className="font-mono">POST /calls</code> with{" "}
              <code className="font-mono">&quot;direction&quot;: &quot;inbound&quot;</code>: it runs the same webhook flow.
            </p>
          </Card>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="text-xs" asChild>
              <a href="/docs" target="_blank" rel="noreferrer">Full API docs</a>
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => copy(`${API_BASE_URL}`, "Base URL")}>
              <Copy className="mr-1.5 h-3 w-3" /> Copy base URL
            </Button>
          </div>
          <p className="text-xs text-stone-500">
            Verify webhooks by computing HMAC-SHA256 of <code className="font-mono">timestamp.body</code> with your signing secret and comparing it to{" "}
            <code className="font-mono">X-Signature</code>. Reject payloads whose timestamp is older than 5 minutes.
          </p>
        </div>
      )}

      {tab === "explorer" && <ApiExplorer />}

      {tab === "mcp" && (
        <McpTab
          tools={mcpToolsQuery.data}
          onCreateKey={() => {
            setKeyName("AI agent (read-only)");
            setKeyMode("test");
            setKeyScopes([...MCP_STARTER_SCOPES]);
            setKeyOpen(true);
          }}
          keys={
            keys.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-stone-900">Your API keys</h3>
                <ApiKeysTable keys={keys} loading={keysQuery.isLoading} onSecret={setRevealedSecret} />
              </div>
            ) : null
          }
        />
      )}

      {/* Create key */}
      <Dialog open={keyOpen} onOpenChange={setKeyOpen}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createKey.mutate({
                name: keyName.trim(),
                mode: keyMode,
                scopes: keyScopes,
                allowed_ips: parseIps(keyIps).ips,
                expires_at: keyExpiryDays > 0 ? new Date(Date.now() + keyExpiryDays * 86_400_000).toISOString() : null,
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>Create API key</DialogTitle>
              <DialogDescription className="text-xs">Grant only the scopes this integration needs.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Name *</Label>
                <Input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Production backend" className="text-xs" required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Mode</Label>
                <div className="flex gap-2">
                  {(["test", "live"] as const).map((m) => (
                    <Button key={m} type="button" size="sm" variant={keyMode === m ? "default" : "outline"} className="text-xs capitalize" onClick={() => setKeyMode(m)}>
                      {m}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Scopes</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {ALL_SCOPES.map((s) => (
                    <label key={s} className="flex items-center gap-2 text-xs font-mono">
                      <input type="checkbox" checked={keyScopes.includes(s)} onChange={() => setKeyScopes(toggle(keyScopes, s))} />
                      {s}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="key-expiry" className="text-xs">Expires</Label>
                <select
                  id="key-expiry"
                  value={keyExpiryDays}
                  onChange={(e) => setKeyExpiryDays(Number(e.target.value))}
                  className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value={0}>Never</option>
                  <option value={30}>In 30 days</option>
                  <option value={90}>In 90 days</option>
                  <option value={365}>In 1 year</option>
                </select>
                <p className="text-xs text-stone-500">Keys that expire are safer. You&apos;ll see a warning before they do.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="key-ips" className="text-xs">Only allow these IP addresses (optional)</Label>
                <Input id="key-ips" value={keyIps} onChange={(e) => setKeyIps(e.target.value)} placeholder="203.0.113.7, 10.0.0.0/8" className="font-mono text-xs" aria-invalid={parseIps(keyIps).invalid.length > 0} />
                {parseIps(keyIps).invalid.length > 0 ? (
                  <p role="alert" className="text-xs text-destructive">Not a valid IP or range: {parseIps(keyIps).invalid[0]}</p>
                ) : (
                  <p className="text-xs text-stone-500">Your servers&apos; addresses. A leaked key is useless anywhere else.</p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="text-xs" onClick={() => setKeyOpen(false)}>Cancel</Button>
              <Button type="submit" className="text-xs" disabled={createKey.isPending || !keyName.trim() || keyScopes.length === 0 || parseIps(keyIps).invalid.length > 0}>
                {createKey.isPending ? "Creating..." : "Create key"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* One-time secret reveal */}
      <Dialog open={!!revealedSecret} onOpenChange={(o) => !o && setRevealedSecret(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Copy your API key now</DialogTitle>
            <DialogDescription className="text-xs">This is the only time it will be shown.</DialogDescription>
          </DialogHeader>
          <code className="block break-all rounded-md bg-stone-100 p-3 text-xs font-mono">{revealedSecret}</code>
          <DialogFooter>
            <Button className="text-xs" onClick={() => revealedSecret && copy(revealedSecret, "API key")}>
              <Copy className="mr-1.5 h-3 w-3" /> Copy
            </Button>
            <Button variant="outline" className="text-xs" onClick={() => setRevealedSecret(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add webhook */}
      <Dialog open={hookOpen} onOpenChange={setHookOpen}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createHook.mutate({ url: hookUrl.trim(), events: hookEvents });
            }}
          >
            <DialogHeader>
              <DialogTitle>Add webhook endpoint</DialogTitle>
              <DialogDescription className="text-xs">HTTPS only. Failed deliveries are retried with backoff.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Endpoint URL *</Label>
                <Input type="url" pattern="https://.*" value={hookUrl} onChange={(e) => setHookUrl(e.target.value)} placeholder="https://example.com/hooks/calls" className="font-mono text-xs" required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Events</Label>
                <div className="grid grid-cols-1 gap-1.5">
                  {ALL_EVENTS.map((ev) => (
                    <label key={ev} className="flex items-center gap-2 text-xs font-mono">
                      <input type="checkbox" checked={hookEvents.includes(ev)} onChange={() => setHookEvents(toggle(hookEvents, ev))} />
                      {ev}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="text-xs" onClick={() => setHookOpen(false)}>Cancel</Button>
              <Button type="submit" className="text-xs" disabled={createHook.isPending || !hookUrl || hookEvents.length === 0}>
                {createHook.isPending ? "Adding..." : "Add endpoint"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!revealedHookSecret} onOpenChange={(o) => !o && setRevealedHookSecret(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Signing secret</DialogTitle>
            <DialogDescription className="text-xs">Use it to verify X-Signature. Shown once.</DialogDescription>
          </DialogHeader>
          <code className="block break-all rounded-md bg-stone-100 p-3 text-xs font-mono">{revealedHookSecret}</code>
          <DialogFooter>
            <Button className="text-xs" onClick={() => revealedHookSecret && copy(revealedHookSecret, "Signing secret")}>
              <Copy className="mr-1.5 h-3 w-3" /> Copy
            </Button>
            <Button variant="outline" className="text-xs" onClick={() => setRevealedHookSecret(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
