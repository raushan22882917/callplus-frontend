/** What the assistant should offer on each page. Longest matching path wins. */
const PAGE_ASK: { prefix: string; ask: string }[] = [
  { prefix: "/customers", ask: "Help me with customers. Find, add, change, or remove someone when I ask." },
  { prefix: "/tickets", ask: "Help me with tickets. Show what is open, update one, or add a comment." },
  { prefix: "/calls", ask: "Look at recent calls and tell me what needs a follow-up." },
  { prefix: "/agents", ask: "Help me with voice agents. List them, draft one, or change a greeting and instructions." },
  { prefix: "/campaigns", ask: "Help me with campaigns. List them, draft one, or pause one. Do not start sending." },
  { prefix: "/crm/deals", ask: "Help me with deals. List them, add one, or move a stage." },
  { prefix: "/crm/tasks", ask: "Help me with tasks. Show what is open, add one, or mark one done." },
  { prefix: "/crm", ask: "Help me with leads. Find one, add one, change its stage, or remove it when I ask." },
  { prefix: "/whatsapp", ask: "Help me with WhatsApp: what is connected and what I should set up next." },
  { prefix: "/phone-numbers", ask: "Look at my phone numbers and which agent answers each. Change the agent if I ask." },
  { prefix: "/email", ask: "Help me with email campaigns. Draft one, do not send it." },
  { prefix: "/billing", ask: "Look at our plan and usage and tell me, in simple words, whether we should change plan or top up." },
  { prefix: "/inbox", ask: "Help me with the inbox. Summarise what is waiting and draft a reply." },
  { prefix: "/channels", ask: "Help me with channels. Say which ones are on and what is missing." },
  { prefix: "/integrations", ask: "Help me see which tools are connected and what I should connect next." },
  { prefix: "/workflows", ask: "Help me understand my automations and which one to turn on." },
  { prefix: "/blocklist", ask: "Help me with the block list. Show it, add a number, or remove one when I ask." },
  { prefix: "/operations/appointments", ask: "Help me with appointments. Show upcoming ones, book one, or move one." },
  { prefix: "/operations", ask: "Help me with follow-ups, collections and appointments on this page." },
  { prefix: "/telephony", ask: "Help me with call routing, queues and the dialer on this page." },
  { prefix: "/team", ask: "Help me understand who is on the team and what each role can do." },
  { prefix: "/settings", ask: "Help me with the settings on this page, in simple words." },
  { prefix: "/insights", ask: "Summarise what the numbers on this page mean and what I should do next." },
  { prefix: "/payments", ask: "Help me understand payments and what is waiting to be collected." },
  { prefix: "/guardrails", ask: "Help me review the rules the agents must follow." },
  { prefix: "/developers", ask: "Help me with API keys and webhooks, without showing any secret." },
  { prefix: "/workspace", ask: "Help me with workspace routing and who answers calls." },
  { prefix: "/dashboard", ask: "Summarise how calls and tickets are doing, and what I should do next." },
  { prefix: "/live", ask: "Explain what is happening on the live calls page." },
  { prefix: "/audit-log", ask: "Help me read the recent changes on this page." },
]

export function askForPage(pathname: string): string {
  const clean = (pathname || "/").split("?")[0].replace(/\/+$/, "") || "/"
  const hit = PAGE_ASK.filter((item) => clean === item.prefix || clean.startsWith(`${item.prefix}/`)).sort(
    (a, b) => b.prefix.length - a.prefix.length,
  )[0]
  return hit?.ask ?? "Help me with what is on this page. You can look things up, add them, change them, or remove them when I ask."
}

const REFRESH_KEYS = [
  "customers",
  "tickets",
  "ai-agents",
  "campaigns",
  "crm",
  "knowledge-documents",
  "phone-numbers",
  "blocked-callers",
  "appointments",
  "calls",
]

export function refreshAfterAssistant(invalidate: (queryKey: string[]) => void) {
  for (const key of REFRESH_KEYS) invalidate([key])
}
