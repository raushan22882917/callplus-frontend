"use client";

import { useState } from "react";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { InvoiceList } from "@/components/billing/invoice-list";
import { WalletPanel } from "@/components/billing/wallet-panel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Pay as you go: top up the wallet once, and calls, WhatsApp and email are charged from it
 * as they are used. Every payment's GST invoice is under the Invoices tab.
 */
export default function BillingPage() {
  const [tab, setTab] = useState<"overview" | "invoices">("overview");

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Billing &amp; invoices
          </h1>
          <div className="inline-flex items-center gap-1.5" role="tablist" aria-label="Billing sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "overview"}
              onClick={() => setTab("overview")}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-medium transition",
                tab === "overview"
                  ? "bg-muted text-foreground ring-1 ring-border"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "invoices"}
              onClick={() => setTab("invoices")}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-medium transition",
                tab === "invoices"
                  ? "bg-muted text-foreground ring-1 ring-border"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Invoices
            </button>
          </div>
        </div>

        <Button variant="outline" size="sm" className="rounded-full text-xs" asChild>
          <Link href="/billing/usage">
            <BarChart3 className="mr-1.5 h-3.5 w-3.5" /> Usage &amp; pricing
          </Link>
        </Button>
      </div>

      {tab === "overview" ? <WalletPanel /> : <InvoiceList />}
    </div>
  );
}
