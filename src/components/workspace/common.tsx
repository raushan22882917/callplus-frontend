"use client";

import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import type { AgentStatus } from "@/lib/api/workspace";
import { TabStrip } from "@/components/ui/tabs";

export const selectClass =
  "h-9 w-full rounded-lg border border-stone-200 bg-card px-3 text-xs text-stone-700 focus:border-stone-400 focus:outline-none";

const tabs = [
  { href: "/workspace", label: "Agent console" },
  { href: "/workspace/supervisor", label: "Supervisor" },
  { href: "/workspace/routing", label: "Routing" },
];

export function WorkspaceTabs() {
  const pathname = usePathname();
  return (
    <TabStrip
      label="Workspace sections"
      active={tabs.find((t) => t.href === pathname)?.href ?? ""}
      items={tabs.map((t) => ({ id: t.href, label: t.label, href: t.href }))}
    />
  );
}

export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

const sentimentVariant = {
  positive: "success",
  neutral: "secondary",
  negative: "destructive",
} as const;

export function SentimentBadge({ sentiment }: { sentiment: string | null }) {
  if (!sentiment) return <span className="text-[11px] text-stone-400">no sentiment yet</span>;
  const variant = sentimentVariant[sentiment as keyof typeof sentimentVariant] ?? "secondary";
  return (
    <Badge variant={variant} className="text-[11px] capitalize">
      {sentiment}
    </Badge>
  );
}

const statusVariant: Record<AgentStatus, "success" | "warning" | "info" | "secondary"> = {
  available: "success",
  busy: "warning",
  away: "info",
  offline: "secondary",
};

export function StatusBadge({ status }: { status: AgentStatus }) {
  return (
    <Badge variant={statusVariant[status]} className="text-[11px] capitalize">
      {status}
    </Badge>
  );
}

export function HandlerBadge({ handler, name }: { handler: "ai" | "human"; name?: string | null }) {
  return handler === "human" ? (
    <Badge variant="purple" className="text-[11px]">
      {name ? `Human · ${name}` : "Human"}
    </Badge>
  ) : (
    <Badge variant="info" className="text-[11px]">
      AI agent
    </Badge>
  );
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-xs text-stone-500">{children}</p>;
}
