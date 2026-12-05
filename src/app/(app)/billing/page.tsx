"use client";

import { Suspense } from "react";
import { InvoiceList } from "@/components/billing/invoice-list";
import { PayPalReturn } from "@/components/billing/paypal-return";
import { PacksPanel } from "@/components/billing/packs-panel";
import { PageHeader } from "@/components/app/page-header";

/** All of billing on one page: the plan (calls, WhatsApp and email together), paying for it, and every invoice. */
export default function BillingPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={null}>
        <PayPalReturn />
      </Suspense>
      <PageHeader
        title="Billing"
        description="Your plan for calls, WhatsApp and email, how to pay for it, and every GST invoice, in one place."
      />

      <div className="space-y-8">
        <PacksPanel />

        <InvoiceList />
      </div>
    </div>
  );
}
