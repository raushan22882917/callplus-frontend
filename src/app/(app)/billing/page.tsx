"use client";

import { Suspense } from "react";
import { InvoiceList } from "@/components/billing/invoice-list";
import { PayPalReturn } from "@/components/billing/paypal-return";
import { WalletPanel } from "@/components/billing/wallet-panel";
import { PageHeader } from "@/components/app/page-header";

/**
 * Pay as you go: top up the wallet once, and calls, WhatsApp and email are charged from it
 * as they are used. No monthly fee and no pack to buy. Every payment's GST invoice is below.
 */
export default function BillingPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={null}>
        <PayPalReturn />
      </Suspense>
      <PageHeader
        title="Billing"
        description="Top up your wallet and pay only for what you use: calls by the minute, WhatsApp and email by the message. No monthly fee."
      />

      <div className="space-y-8">
        <WalletPanel />
        <InvoiceList />
      </div>
    </div>
  );
}
